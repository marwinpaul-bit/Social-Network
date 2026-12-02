/* ---------- Graph: adjacency list (Map of Sets) ---------- */
const adj = new Map();
const addUser = (name) => {
  if (!adj.has(name)) adj.set(name, new Set());
};
const addEdge = (u, v) => {
  adj.get(u).add(v);
  adj.get(v).add(u);
};

[
  "Marwin",
  "Gian",
  "Jam",
  "Dankun",
  "JackoLyn",
  "MaysueGatFukiko",
  "Angelo",
  "Tung",
  "Spyngchina",
  "Madat",
  "Luigi",
  "Mario",
  "Congkiann",
  "Lawrence",
].forEach(addUser);
[
  ["Marwin", "Gian"],
  ["Marwin", "Jam"],
  ["Marwin", "Dankun"],
  ["Gian", "Jam"],
  ["Gian", "JackoLyn"],
  ["Jam", "JackoLyn"],
  ["Jam", "Tung"],
  ["Dankun", "Tung"],
  ["Dankun", "Angelo"],
  ["Dankun", "MaysueGatFukiko"],
  ["Tung", "MaysueGatFukiko"],
  ["Tung", "Spyngchina"],
  ["MaysueGatFukiko", "JackoLyn"],
  ["Angelo", "Spyngchina"],
  ["Spyngchina", "Madat"],
  ["Spyngchina", "Luigi"],
  ["Madat", "Mario"],
  ["Luigi", "Mario"],
  ["Luigi", "Congkiann"],
  ["Mario", "Lawrence"],
  ["Congkiann", "Lawrence"],
].forEach(([u, v]) => addEdge(u, v));

/* ---------- BFS, limited to 2 levels ---------- */
function bfsSuggest(start, maxDepth = 2) {
  const dist = new Map([[start, 0]]);
  const parents = new Map([[start, []]]);
  const queue = [start];
  const log = [];

  while (queue.length) {
    const u = queue.shift();
    if (dist.get(u) === maxDepth) {
      log.push(`<b>${u}</b> (level ${dist.get(u)}): Suggested friend`);
      continue;
    }
    const found = [];
    for (const v of adj.get(u)) {
      if (!dist.has(v)) {
        dist.set(v, dist.get(u) + 1);
        parents.set(v, [u]);
        queue.push(v);
        found.push(v);
      } else if (dist.get(v) === dist.get(u) + 1) {
        parents.get(v).push(u); // another route = another mutual friend
      }
    }
    log.push(
      `<b>${u}</b> (level ${dist.get(u)}): Friends with ${found.length ? found.join(", ") : "nobody new"}`,
    );
  }

  // Level-2 users are the suggestions; their parents are the mutual friends.
  const suggestions = [...dist]
    .filter(([, d]) => d === 2)
    .map(([name]) => ({ name, mutuals: parents.get(name) }))
    .sort(
      (x, y) =>
        y.mutuals.length - x.mutuals.length || x.name.localeCompare(y.name),
    );

  return { dist, suggestions, log };
}

/* ---------- User Interface ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
let selected = [...adj.keys()][0];

function fillSelects() {
  const names = [...adj.keys()];
  const opts = names.map((n) => `<option>${esc(n)}</option>`).join("");
  const prev = [$("who").value, $("a").value, $("b").value];
  $("who").innerHTML = $("a").innerHTML = $("b").innerHTML = opts;
  $("who").value = selected;
  $("a").value = prev[1] || names[0];
  $("b").value = prev[2] || names[1];
}

function render() {
  const { dist, suggestions, log } = bfsSuggest(selected);
  const names = [...adj.keys()];
  const pos = new Map(
    names.map((n, i) => {
      const ang = (i / names.length) * 2 * Math.PI - Math.PI / 2;
      return [n, [320 + 255 * Math.cos(ang), 320 + 255 * Math.sin(ang)]];
    }),
  );
  const mutualPairs = new Set(
    suggestions.flatMap((s) =>
      s.mutuals.map((m) => [m, s.name].sort().join("|")),
    ),
  );

  let svg = "";
  for (const u of names)
    for (const v of adj.get(u)) {
      if (u > v) continue;
      const [x1, y1] = pos.get(u),
        [x2, y2] = pos.get(v);
      const key = [u, v].sort().join("|");
      let color = "var(--line)",
        w = 1.5;
      if (u === selected || v === selected) {
        color = "var(--me)";
        w = 3;
      } else if (mutualPairs.has(key)) {
        color = "var(--sugg)";
        w = 3;
      }
      svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}"/>`;
    }
  for (const n of names) {
    const [x, y] = pos.get(n),
      d = dist.get(n);
    const fill =
      d === 0
        ? "var(--me)"
        : d === 1
          ? "var(--friend)"
          : d === 2
            ? "var(--sugg)"
            : "var(--idle)";
    const ty = y + (y < 320 ? -30 : 38);
    svg +=
      `<g class="node" data-name="${esc(n)}"><circle cx="${x}" cy="${y}" r="${d === 0 ? 22 : 18}" fill="${fill}"/>` +
      `<text x="${x}" y="${ty}" text-anchor="middle">${esc(n)}</text></g>`;
  }
  $("graph").innerHTML = svg;
  $("graph")
    .querySelectorAll(".node")
    .forEach(
      (g) =>
        (g.onclick = () => {
          selected = g.dataset.name;
          $("who").value = selected;
          render();
        }),
    );

  const friends = [...dist].filter(([, d]) => d === 1).length;
  $("sugg-title").textContent =
    `Suggestions for ${selected} (${friends} friend${friends === 1 ? "" : "s"})`;
  $("suggestions").innerHTML = suggestions.length
    ? suggestions
        .map(
          (s) => `
    <li class="sugg">
      <div><b>${esc(s.name)}</b>
        <small><span class="badge">${s.mutuals.length}</span>mutual: ${s.mutuals.map(esc).join(", ")}</small></div>
      <button data-add="${esc(s.name)}">Add friend</button>
    </li>`,
        )
        .join("")
    : `<li class="sugg"><small>No suggestions yet. Connect ${esc(selected)} to someone who has other friends.</small></li>`;
  $("suggestions")
    .querySelectorAll("[data-add]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          addEdge(selected, b.dataset.add);
          say(`${selected} and ${b.dataset.add} are now friends.`);
          render();
        }),
    );
  $("trace").innerHTML = log.join("\n");
}

const say = (msg) => ($("status").textContent = msg);

$("who").onchange = (e) => {
  selected = e.target.value;
  render();
};
$("link").onclick = () => {
  const u = $("a").value,
    v = $("b").value;
  if (u === v) return say("Pick two different users.");
  if (adj.get(u).has(v)) return say(`${u} and ${v} are already friends.`);
  addEdge(u, v);
  say(`${u} and ${v} are now friends.`);
  render();
};
$("addUser").onclick = () => {
  const name = $("newName").value.trim();
  if (!name) return say("Type a name first.");
  if (adj.has(name)) return say(`${name} already exists.`);
  addUser(name);
  $("newName").value = "";
  say(`${name} joined with no friends yet.`);
  fillSelects();
  render();
};

fillSelects();
render();

/**
 * Trim each opening until its rim passes every vertex at most once.
 *
 * The neighbours of a vertex form a ring. A vertex of an opening stays while
 * exactly one run of that ring, at least two vertices long, belongs to the
 * opening. A vertex outside keeps the longest such run. Vertices only leave an
 * opening, so the passes end.
 *
 * @param indices Closed skin whose edges each join two triangles. The triangles
 *   around a vertex then form one ring.
 * @param labels Zero for outer skin or the opening's number, per vertex, changed
 *   in place.
 * @param incident Triangles containing at least one opening vertex, when already collected.
 * @returns Whether a vertex left an opening.
 */
export function trimHumanOpeningRims(
  indices: ArrayLike<number>,
  labels: Int32Array,
  incident?: readonly number[],
): boolean {
  const near: readonly number[] = incident ?? collect();
  let changed = false;
  function collect(): number[] {
    const result: number[] = [];
    for (let t = 0; t < indices.length; t += 3) {
      const a = indices[t]!;
      const b = indices[t + 1]!;
      const c = indices[t + 2]!;
      if (labels[a] || labels[b] || labels[c]) result.push(a, b, c);
    }
    return result;
  }
  const corners = (visit: (v: number, a: number, b: number) => void): void => {
    for (let t = 0; t < near.length; t += 3)
      for (let k = 0; k < 3; ++k)
        visit(near[t + k]!, near[t + (k + 1) % 3]!, near[t + (k + 2) % 3]!);
  };
  for (;;) {
    // The runs that end around each vertex, and whether one has two vertices.
    const runs: Map<number, number> = new Map();
    const wide: Set<number> = new Set();
    corners((v, a, b) => {
      const own: number = labels[v]!;
      const label: number = labels[a]!;
      if (label === 0 || (own !== 0 && label !== own)) return;
      if (labels[b] === label) wide.add(v);
      else runs.set(v, (runs.get(v) ?? 0) + 1);
    });
    const dropped: Set<number> = new Set();
    for (const v of near)
      if (labels[v] !== 0 && (!wide.has(v) ||
        (runs.get(v) ??
        0) > 1))
        dropped.add(v);
    if (!dropped.size) {
      const rings: Map<number, Map<number, number>> = new Map();
      for (const [v, count] of runs)
        if (labels[v] === 0 && count > 1) rings.set(v, new Map());
      if (!rings.size) return changed;
      corners((v, a, b) => {
        rings.get(v)?.set(a, b);
      });
      for (const ring of rings.values()) {
        // A tie keeps the run containing the least vertex, in either winding.
        let best: number[] = [];
        let least: number = Infinity;
        for (const [a, start] of ring) {
          if (labels[start] === 0 || labels[a] === labels[start]) continue;
          const run: number[] = [];
          let first: number = start;
          for (let v = start; labels[v] === labels[start]; v = ring.get(v)!) {
            run.push(v);
            if (v < first) first = v;
          }
          if (
            run.length > best.length ||
            (run.length === best.length &&
            first < least)
          ) {
            for (const v of best) dropped.add(v);
            best = run;
            least = first;
          } else for (const v of run) dropped.add(v);
        }
      }
    }
    if (dropped.size) changed = true;
    for (const v of dropped) labels[v] = 0;
  }
}

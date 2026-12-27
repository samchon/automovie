import { AutoMovieGeometryPriorityQueueOperations } from "@automovie/geometry";

/**
 * Give each zero-area triangle the chart of a neighbour in its own group.
 *
 * Visit only newly reachable triangles. A later triangle can use a chart
 * assigned in this pass, an earlier one waits until the next pass. Ties
 * still follow corner order and the first chart reaching a physical vertex.
 */
export function adoptHumanSkinCharts(
  chart: Int32Array, corners: ArrayLike<number>, physical: ArrayLike<number>, groups: ArrayLike<number>,
): Int32Array {
  if (!chart.includes(-1)) return chart;
  const byGroup = new Map<number, Map<number, number>>();
  const waiting = new Map<Map<number, number>, Map<number, number[]>>();
  const queued = new Uint8Array(chart.length);
  const todo = AutoMovieGeometryPriorityQueueOperations.createBinaryMinHeap<readonly [number, number]>(
    ([pass, t], [other, u]) => pass < other || (pass === other && t < u),
  );
  const vertex = (t: number, k: number): number => physical[corners[3 * t +
    k]!]!;
  for (let t = 0; t < chart.length; ++t) {
    if (chart[t]! < 0) continue;
    const group = groups[t]!;
    let touching = byGroup.get(group);
    if (!touching) byGroup.set(group, touching = new Map());
    for (let k = 0; k < 3; ++k) {
      const id = vertex(t, k);
      if (!touching.has(id)) touching.set(id, chart[t]!);
    }
  }
  let open = 0;
  for (let t = 0; t < chart.length; ++t) {
    if (chart[t]! >= 0) continue;
    ++open;
    const touching = byGroup.get(groups[t]!);
    if (!touching) continue;
    let pending = waiting.get(touching);
    if (!pending) waiting.set(touching, pending = new Map());
    for (let k = 0; k < 3; ++k) {
      const id = vertex(t, k);
      if (touching.has(id)) {
        queued[t] = 1;
        todo.push([0, t]);
        break;
      }
      const list = pending.get(id);
      if (list) list.push(t);
      else pending.set(id, [t]);
    }
  }
  while (todo.size()) {
    const [pass, t] = todo.pop();
    const touching = byGroup.get(groups[t]!)!;
    const pending = waiting.get(touching)!;
    const adopted = touching.get(vertex(t, 0)) ??
      touching.get(vertex(t, 1)) ??
      touching.get(vertex(t, 2));
    if (adopted === undefined)
      throw new Error("A queued skin triangle has no neighbour in its group.");
    chart[t] = adopted;
    --open;
    for (let k = 0; k < 3; ++k) {
      const id = vertex(t, k);
      if (touching.has(id)) continue;
      touching.set(id, adopted);
      for (const u of pending.get(id) ?? []) {
        if (queued[u]) continue;
        queued[u] = 1;
        todo.push([u < t ? pass + 1 : pass, u]);
      }
      pending.delete(id);
    }
  }
  if (open) throw new Error("A surface without area cannot carry skin charts.");
  return chart;
}

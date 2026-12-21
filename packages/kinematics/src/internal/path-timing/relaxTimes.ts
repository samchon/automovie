import type { ITimeConflict } from "./ITimeConflict";
import type { ITimeEdge } from "./ITimeEdge";
import type { ITimed } from "./ITimed";

/**
 * Strict Bellman–Ford relaxation from a virtual source reaches all components.
 *
 * SciPy e29dcb65 scipy/sparse/csgraph/_shortest_path.pyx:1094–1132,
 * 1374–1405 and tests/test_shortest_path.py:328–344. Keep predecessor edges
 * to distinguish parallel constraints. Exact sums need no cycle tolerance.
 */
export function relaxTimes(
  count: number,
  edges: readonly ITimeEdge[],
  bound: "low" | "high",
): ITimed<bigint[]> | ITimeConflict {
  const times: bigint[] = new Array<bigint>(count).fill(0n);
  const incoming: ITimeEdge[] = new Array<ITimeEdge>(count);
  const useHigh: boolean = bound === "high";
  const edgeCount: number = edges.length;
  let changed: number = -1;
  for (let pass: number = 0; pass < count; pass++) {
    changed = -1;
    for (let i: number = 0; i < edgeCount; ++i) {
      const edge: ITimeEdge = edges[i]!;
      const value: bigint = times[edge.from] + (useHigh ? edge.high : edge.low);
      if (value >= times[edge.to]) continue;
      times[edge.to] = value;
      incoming[edge.to] = edge;
      changed = edge.to;
    }
    if (changed < 0) return { success: true, value: times };
  }
  // The changed vertex may be downstream. Discard the entire possible tail.
  for (let i: number = 0; i < count; i++) changed = incoming[changed].from;
  const start: number = changed;
  const path: ITimeEdge[] = [];
  let low: bigint = 0n;
  let high: bigint = 0n;
  do {
    const edge: ITimeEdge = incoming[changed];
    path.push(edge);
    low += edge.low;
    high += edge.high;
    changed = edge.from;
  } while (changed !== start);
  return {
    success: false,
    type: high < 0n ? "cycle" : "indeterminate",
    path: path.reverse(),
    low,
    high,
  };
}

import type { IMomentEdge } from "./IMomentEdge";

/**
 * Compute exact least closure on a finite acyclic held-edge graph in one topological pass.
 *
 * Uses Kahn's algorithm with an integer queue and indegree counts over active vertices,
 * updating strictly on increase from untouched initial floors. Returns `false` (leaving
 * `early` untouched) whenever a paired reverse edge, residual cycle, opposite-signed zero
 * tie, movement of fixed owner 0, nonfinite arithmetic, or failed bound check requires the
 * general cyclic relaxation fallback.
 *
 * @param leaving Outgoing edges for each vertex in the active (or full) index space.
 * @param indegree Precomputed indegree per vertex (mutated in place on the DAG attempt).
 * @param early Initial floor per vertex; overwritten only after full verification succeeds.
 * @param zeroIndex Index of fixed owner 0 in `early`, or `-1` when owner 0 is absent.
 * @param stats Optional diagnostic counters for vertex removals and edge relaxations.
 */
export function relaxAcyclicMoments(
  leaving: readonly (readonly IMomentEdge[])[],
  indegree: Int32Array,
  early: Float64Array,
  zeroIndex: number,
  stats?: { dag: boolean; visited: number; relaxed: number },
): boolean {
  const count: number = early.length;
  const candidate: Float64Array = early.slice();
  const queue: Int32Array = new Int32Array(count);
  let head: number = 0;
  let tail: number = 0;
  for (let i: number = 0; i < count; ++i) {
    if (indegree[i] === 0) queue[tail++] = i;
  }
  if (tail === 0) return false;

  let relaxed: number = 0;
  while (head < tail) {
    const from: number = queue[head++]!;
    const base: number = candidate[from]!;
    const out: readonly IMomentEdge[] = leaving[from]!;
    for (let i: number = 0; i < out.length; ++i) {
      const edge: IMomentEdge = out[i]!;
      ++relaxed;
      const to: number = edge.to;
      const current: number = candidate[to]!;
      const second: number = base + edge.least;
      // A moment without a floor and an overflowing sum both read as an infinity.
      if (Math.abs(second) === Infinity) return false;
      if (second === 0 && current === 0 && !Object.is(second, current))
        return false;
      if (second > current) {
        if (to === zeroIndex) return false;
        candidate[to] = second;
      }
      const nextDeg: number = indegree[to]! - 1;
      indegree[to] = nextDeg;
      if (nextDeg === 0) queue[tail++] = to;
    }
  }
  if (tail !== count) return false;
  if (zeroIndex >= 0 && !Object.is(candidate[zeroIndex], early[zeroIndex]))
    return false;
  // Verify every edge holds strictly on the finished candidate before committing.
  for (let from: number = 0; from < count; ++from) {
    const base: number = candidate[from]!;
    if (Math.abs(base) === Infinity) return false;
    const out: readonly IMomentEdge[] = leaving[from]!;
    for (let i: number = 0; i < out.length; ++i) {
      const edge: IMomentEdge = out[i]!;
      const bound: number = base + edge.least;
      if (Math.abs(bound) === Infinity || bound > candidate[edge.to]!) return false;
    }
  }
  early.set(candidate);
  if (stats !== undefined) {
    stats.dag = true;
    stats.visited = tail;
    stats.relaxed = relaxed;
  }
  return true;
}

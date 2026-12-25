import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRing } from "./IMomentRing";
import { closedRing } from "./closedRing";

/**
 * Raise times until every edge holds, or find a ring that asks for more than nothing.
 *
 * Each double sweep reads the edges to higher numbers upward and those to lower numbers
 * downward. A moment that did not move since its last turn is left out. Without a ring
 * the longest chain has one edge fewer than there are moments, and that many sweeps end
 * it.
 *
 * @param leaving Edges that leave each moment.
 * @param giving What every edge gives way for each unit of its share.
 * @param times Seconds, raised in place.
 * @param slack Seconds by which an edge may be short.
 * @reference SciPy e29dcb65, scipy/sparse/csgraph/_shortest_path.pyx, `_bellman_ford_directed` and `johnson`: repeated relaxation from a start of zero for every vertex, and predecessors that show a ring. Departure: longest ways, edges in two orders of their vertices, and a search for a ring after each double sweep.
 */
export function relaxMoments(
  leaving: readonly (readonly IMomentEdge[])[],
  giving: number,
  times: Float64Array,
  slack: number,
): IMomentRing | null {
  const count: number = times.length;
  const causes: (IMomentEdge | null)[] = new Array<IMomentEdge | null>(count).fill(
    null,
  );
  let moved: Uint8Array = new Uint8Array(count).fill(1);
  for (;;) {
    const next: Uint8Array = new Uint8Array(count);
    let changed: boolean = false;
    for (let turn: number = 0; turn < 2 * count; ++turn) {
      const upward: boolean = turn < count;
      const from: number = upward ? turn : 2 * count - 1 - turn;
      if (moved[from] === 0 && next[from] === 0) continue;
      for (const edge of leaving[from]) {
        if (upward ? edge.to < from : edge.to > from) continue;
        const second: number = times[from] + edge.least - giving * edge.share;
        if (second <= times[edge.to] + slack) continue;
        times[edge.to] = second;
        causes[edge.to] = edge;
        next[edge.to] = 1;
        changed = true;
      }
    }
    if (!changed) return null;
    const ring: IMomentRing | null = closedRing(causes);
    if (ring !== null) return ring;
    moved = next;
  }
}

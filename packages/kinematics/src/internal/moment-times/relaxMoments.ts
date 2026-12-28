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
 * @reference [SciPy](https://github.com/scipy/scipy): Bellman-Ford relaxation and predecessor cycle detection.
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
  let rounded = false;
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
        if (second <= times[edge.to]!) continue;
        if (second <= times[edge.to]! + slack) {
          rounded = true;
          continue;
        }
        times[edge.to] = second;
        causes[edge.to] = edge;
        next[edge.to] = 1;
        changed = true;
      }
    }
    if (!changed) {
      // Slack prevents an inconsistent ring of rounded differences from
      // moving forever. On a feasible clock it must not erase a distinct
      // tied sample. Keep a strict closure only when every edge can hold.
      if (rounded && slack > 0) {
        const exact = times.slice();
        if (relaxMoments(leaving, giving, exact, 0) === null) times.set(exact);
      }
      return null;
    }
    const ring: IMomentRing | null = closedRing(causes);
    if (ring !== null) return ring;
    moved = next;
  }
}

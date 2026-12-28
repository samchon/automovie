import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { momentEdge } from "./momentEdge";

/**
 * The bounds of all rows, and the floor under the moments that need it.
 *
 * @param late Moments that no row keeps above the floor.
 * @param floor Second before which none of them may lie.
 * @param gives Whether the bounds that may give way do so by one second for each unit.
 */
export function boundEdges(
  rows: readonly IMomentRow[],
  late: readonly number[],
  floor: number,
  state: IMomentState,
  gives: boolean,
): readonly IMomentEdge[] {
  const edges: IMomentEdge[] = late.map((moment: number): IMomentEdge =>
    momentEdge(state, 0, moment, floor, 0, -1),
  );
  for (const { duration, from, to, least, most, own } of rows) {
    const share: number = gives && own ? 1 : 0;
    if (least > -Infinity) {
      const edge: IMomentEdge = momentEdge(state, from, to, least, share, duration);
      if (edge.from !== edge.to || edge.least > 0) edges.push(edge);
    }
    if (most < Infinity) {
      const edge: IMomentEdge = momentEdge(state, to, from, -most, share, duration);
      if (edge.from !== edge.to || edge.least > 0) edges.push({ ...edge, upper: true });
    }
  }
  return edges;
}

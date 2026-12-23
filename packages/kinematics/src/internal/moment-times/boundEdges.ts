import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { momentEdge } from "./momentEdge";

/**
 * The bounds of all rows, and the begin of the staging before the moments that need it.
 *
 * @param late Moments that no row keeps behind the begin.
 * @param gives Whether the bounds that may give way do so by one second for each unit.
 */
export function boundEdges(
  rows: readonly IMomentRow[],
  late: readonly number[],
  state: IMomentState,
  gives: boolean,
): readonly IMomentEdge[] {
  const edges: IMomentEdge[] = late.map(
    (moment: number): IMomentEdge => momentEdge(state, 0, moment, 0, 0, -1),
  );
  for (const { duration, from, to, least, most, own } of rows) {
    const share: number = gives && own ? 1 : 0;
    if (least > -Infinity) edges.push(momentEdge(state, from, to, least, share, duration));
    if (most < Infinity) edges.push(momentEdge(state, to, from, -most, share, duration));
  }
  return edges;
}

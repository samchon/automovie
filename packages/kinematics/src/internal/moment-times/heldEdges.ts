import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { boundEdges } from "./boundEdges";

/**
 * The bounds between different sets, none above what the present times meet.
 *
 * Times meet a bound within a slack that is far below the tolerance. Asking for no more
 * than they meet keeps them an exact answer, so a later step never finds a ring where
 * an earlier one found times.
 */
export function heldEdges(
  rows: readonly IMomentRow[],
  late: readonly number[],
  floor: number,
  state: IMomentState,
): readonly IMomentEdge[] {
  return boundEdges(rows, late, floor, state, false)
    .filter(({ from, to }: IMomentEdge): boolean => from !== to)
    .map((edge: IMomentEdge): IMomentEdge => ({
      ...edge,
      least: Math.min(edge.least, state.times[edge.to] - state.times[edge.from]),
    }));
}

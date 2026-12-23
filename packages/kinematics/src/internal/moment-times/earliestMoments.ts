import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { heldEdges } from "./heldEdges";
import { relaxMoments } from "./relaxMoments";

/**
 * The second of each moment when all come as early as the bounds let them.
 *
 * Every set begins where its first member stands at the begin of the staging, and the
 * bounds raise it from there. The result is the smallest answer, and there is one.
 */
export function earliestMoments(
  rows: readonly IMomentRow[],
  state: IMomentState,
  slack: number,
): Float64Array {
  const { set, shift, times }: IMomentState = state;
  const early: Float64Array = new Float64Array(times.length).fill(-Infinity);
  set.forEach((owner: number, moment: number): void => {
    early[owner] = Math.max(early[owner], -shift[moment]);
  });
  early[0] = 0;
  const leaving: IMomentEdge[][] = Array.from(times, (): IMomentEdge[] => []);
  for (const edge of heldEdges(rows, [], state)) leaving[edge.from].push(edge);
  relaxMoments(leaving, 0, early, slack);
  return shift.map((after: number, moment: number): number =>
    set[moment] === 0 ? after : early[set[moment]] + after);
}

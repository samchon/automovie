import type { IMomentEdge } from "./IMomentEdge";
import type { IMomentRow } from "./IMomentRow";
import type { IMomentState } from "./IMomentState";
import { momentEdge } from "./momentEdge";

/** Each wish as two bounds that meet at it and give way in proportion to it. */
export function wishEdges(
  rows: readonly IMomentRow[],
  state: IMomentState,
): readonly IMomentEdge[] {
  return rows.flatMap(
    ({ duration, from, to, target, weight }: IMomentRow): IMomentEdge[] => [
      momentEdge(state, from, to, target, weight, duration),
      momentEdge(state, to, from, -target, weight, duration),
    ],
  );
}

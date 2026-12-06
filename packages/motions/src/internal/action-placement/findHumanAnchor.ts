import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Read the last placed anchor with this id, or undefined if none has been placed. */
export function findHumanAnchor(
  self: Pick<IHumanPerformanceState, "index">,
  anchor: string,
): IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined {
  return self.index.anchors.get(anchor);
}

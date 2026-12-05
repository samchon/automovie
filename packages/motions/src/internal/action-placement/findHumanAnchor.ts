import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceIndex } from "./IHumanPerformanceIndex";
import { getHumanPerformanceIndex } from "./getHumanPerformanceIndex";

/** Read the last placed anchor with this id, or undefined if none has been placed. */
export function findHumanAnchor(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "anchors">,
  anchor: string,
): IAutoMovieMotionHumanPerformanceState.IPlacedSubject | undefined {
  const indexed: IHumanPerformanceIndex | undefined =
    getHumanPerformanceIndex(self);
  if (indexed !== undefined) return indexed.anchors.get(anchor);
  for (let i: number = self.anchors.length - 1; i >= 0; --i) {
    const placed: IAutoMovieMotionHumanPerformanceState.IPlacedSubject =
      self.anchors[i]!;
    if (placed.id === anchor) return placed;
  }
  return undefined;
}

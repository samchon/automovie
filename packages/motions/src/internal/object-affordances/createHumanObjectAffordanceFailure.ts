import type { IAutoMovieMotionHumanMeasureFailure } from "@automovie/interface";

/** Describe an unmet object affordance as a measured failure. */
export function createHumanObjectAffordanceFailure(
  props: Omit<IAutoMovieMotionHumanMeasureFailure, "success" | "kind">,
): IAutoMovieMotionHumanMeasureFailure {
  return { success: false, kind: "affordance", ...props };
}

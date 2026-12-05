import type { IAutoMovieMotionHumanRefusalRange } from "@automovie/interface";

import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Give numeric parameter failures one spelling and the exact rejected value. */
export function createHumanRangeRefusal(
  axis: string,
  value: number,
  feasible: IAutoMovieMotionHumanRefusalRange,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): AutoMovieMotionHumanRefusal {
  const accepted: string = Refusal.describe(feasible);
  return new Refusal({
    kind: "parameter",
    axis,
    value,
    feasible,
    reason: `${value}${feasible.unit === "" ? "" : ` ${feasible.unit}`} is outside what ${axis} accepts`,
    fix: `set ${axis} to ${accepted}`,
  });
}

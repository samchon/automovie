import { describeHumanRefusalFeasible } from "./describeHumanRefusalFeasible";
import type { IAutoMovieErrorRange } from "@automovie/interface";
import { createHumanMotionAbort, type HumanMotionAbort } from "./humanMotionAbort";


/** Give numeric parameter failures one spelling and the exact rejected value. */
export function createHumanRangeRefusal(
  axis: string,
  value: number,
  feasible: IAutoMovieErrorRange,
  Refusal: typeof createHumanMotionAbort,
): HumanMotionAbort {
  const accepted: string = describeHumanRefusalFeasible(feasible);
  return Refusal({
    kind: "parameter",
    axis,
    value,
    feasible,
    reason: `${value}${feasible.unit === "" ? "" : ` ${feasible.unit}`} is outside what ${axis} accepts`,
    fix: `set ${axis} to ${accepted}`,
  });
}

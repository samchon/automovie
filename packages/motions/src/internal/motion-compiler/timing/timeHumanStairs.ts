import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartStepClimb,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { readHumanNumericDefault } from "../../reach-placement/readHumanNumericDefault";
import { climbStairsStepTiming } from "../../stair-contact/climbStairsStepTiming";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time a flight at the body's stair cadence and its settle on the last tread. */
export function timeHumanStairs(
  context: IAutoMovieMotionHumanActionContext,
  { count, pattern }: Pick<
    IAutoMovieMotionHumanPartStepClimb["props"],
    "count" | "pattern"
  >,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const timed: ReturnType<typeof climbStairsStepTiming> = climbStairsStepTiming(
    context.body,
    { count, pattern },
  );
  if (!timed.success) return humanValidationFailure(context, timed.errors);
  const { steps, period } = timed.value;
  const arrived: number = steps * period;
  return {
    success: true,
    value: {
      seconds:
        arrived + readHumanNumericDefault(context, "stairs.settle").value * period,
      events: [{ name: "arrived", time: arrived }],
      uses: [],
    },
  };
}

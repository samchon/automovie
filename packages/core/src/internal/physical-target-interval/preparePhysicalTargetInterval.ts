import type { IAutoMoviePhysicalTargetInterval } from "@automovie/interface";

import type { AutoMovieCorePhysicalTargetInterval } from "../../physics/constraint/AutoMovieCorePhysicalTargetInterval";
import { preparePhysicalTargetIntervalClock } from "./preparePhysicalTargetIntervalClock";
import { preparePhysicalTargetIntervalSamplers } from "./preparePhysicalTargetIntervalSamplers";

/** Rebuild a fitted interval's clock and readers from its plan. */
export function preparePhysicalTargetInterval<
  Plan extends IAutoMoviePhysicalTargetInterval.IPlan,
>(plan: Plan, rate: number): AutoMovieCorePhysicalTargetInterval.IPrepared<Plan> {
  const duration: number = plan.step / rate - plan.start;
  const fraction: (t: number) => number = preparePhysicalTargetIntervalClock(
    plan.start,
    duration,
  );
  return {
    plan,
    fraction,
    sample: preparePhysicalTargetIntervalSamplers(plan, duration, fraction),
  };
}

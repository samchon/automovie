import type { IAutoMoviePhysicalTargetInterval } from "@automovie/interface";

import type { AutoMovieEnginePhysicalTargetInterval } from "../../physics/AutoMovieEnginePhysicalTargetInterval";
import { preparePhysicalTargetIntervalClock } from "./preparePhysicalTargetIntervalClock";
import { preparePhysicalTargetIntervalSamplers } from "./preparePhysicalTargetIntervalSamplers";

/** Rebuild a fitted interval's clock and readers from its plan. */
export function preparePhysicalTargetInterval<
  Plan extends IAutoMoviePhysicalTargetInterval.IPlan,
>(plan: Plan, rate: number): AutoMovieEnginePhysicalTargetInterval.IPrepared<Plan> {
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

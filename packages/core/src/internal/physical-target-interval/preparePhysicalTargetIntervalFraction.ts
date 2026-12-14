import type { IAutoMoviePhysicalTargetInterval } from "@automovie/interface";

import { preparePhysicalTargetIntervalClock } from "./preparePhysicalTargetIntervalClock";

/** Prepare a plan's clock at `rate`, preserving both interval endpoints. */
export function preparePhysicalTargetIntervalFraction(
  plan: IAutoMoviePhysicalTargetInterval.IPlan,
  rate: number,
): (t: number) => number {
  return preparePhysicalTargetIntervalClock(
    plan.start,
    plan.step / rate - plan.start,
  );
}

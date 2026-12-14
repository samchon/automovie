import type { IAutoMoviePhysicalTargetInterval } from "@automovie/interface";

import type { PhysicalTargetIntervalSample } from "./PhysicalTargetIntervalSample";
import { preparePhysicalTargetIntervalClock } from "./preparePhysicalTargetIntervalClock";
import { preparePhysicalTargetIntervalSamplers } from "./preparePhysicalTargetIntervalSamplers";

/** Prepare every selected bone's interpolation over a plan at `rate`. */
export function preparePhysicalTargetIntervalSample(
  plan: IAutoMoviePhysicalTargetInterval.IPlan,
  rate: number,
  selection?: readonly string[],
): PhysicalTargetIntervalSample {
  const duration: number = plan.step / rate - plan.start;
  return preparePhysicalTargetIntervalSamplers(
    plan,
    duration,
    preparePhysicalTargetIntervalClock(plan.start, duration),
    selection,
  );
}

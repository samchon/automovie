import { AutoMovieCoreMotionCycle } from "@automovie/core";
import type { IAutoMovieMotionCycle } from "@automovie/interface";

import type { IStrideResult } from "./IStrideResult";

/** Put prepared footfalls on the authored film clock. */
export function prepareStride(
  stride: Omit<IAutoMovieMotionCycle.ITime, "name" | "footfalls">,
  gait: AutoMovieCoreMotionCycle.IMetachronal,
): IStrideResult {
  const feet = AutoMovieCoreMotionCycle.metachronal(gait);
  const clock = AutoMovieCoreMotionCycle.prepareFromTime({
    ...stride,
    name: "stride",
    ...(feet.success ? { footfalls: feet.value } : {}),
  });
  const warnings = [...(feet.warnings ?? []), ...(clock.warnings ?? [])];
  if (!feet.success || !clock.success)
    return {
      success: false,
      value: null,
      errors: [
        ...(feet.success ? [] : feet.errors),
        ...(clock.success ? [] : clock.errors),
      ],
      warnings,
    };
  return { ...clock, warnings };
}

import { IAutoMovieProductionSoundPlan } from "@automovie/interface";

import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";

/*
 * Delegate a frame boundary to the shared rational film-clock nearest-tick rule
 * at the plan's sample rate, including its numeric admission failures.
 */
export function frameToSample(
  plan: IAutoMovieProductionSoundPlan,
  frame: number,
): number {
  return productionFrameBoundaryToGridTick({
    frame,
    frameRate: resolveProductionFrameRate(plan),
    ticksPerSecond: plan.sampleRate,
    rounding: "nearest",
  });
}

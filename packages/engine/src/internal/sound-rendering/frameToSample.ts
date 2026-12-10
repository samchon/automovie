import { IAutoMovieProductionSoundPlan } from "@automovie/interface";

import { productionFrameBoundaryToGridTick } from "../production-clock/productionFrameBoundaryToGridTick";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";

/**
 * Convert a frame boundary to its nearest sample at the plan's sample rate.
 *
 * The shared rational film-clock rule does the conversion and raises its own
 * numeric refusals.
 *
 * @param plan The sound plan, which gives the frame and sample rates.
 * @param frame The frame boundary.
 * @returns The nearest sample index.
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

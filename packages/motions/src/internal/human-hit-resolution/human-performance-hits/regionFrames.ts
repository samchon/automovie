import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IRegions as IHumanPerformanceHitsRegions } from "./IRegions";

/**
 * The body's regions with their bone-local frames, in the body's entry order,
 * which strict first-minimum selection keeps.
 */
export function regionFrames(body: IAutoMovieMotionHumanBody): IHumanPerformanceHitsRegions {
  return Object.entries(body.surfaces.regions) as IHumanPerformanceHitsRegions;
}

import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IRegions } from "./IRegions";

/**
 * The body's regions with their bone-local frames, in the body's entry order,
 * which strict first-minimum selection keeps.
 */
export function regionFrames(body: IAutoMovieMotionHumanBody): IRegions {
  return Object.entries(body.surfaces.regions) as IRegions;
}

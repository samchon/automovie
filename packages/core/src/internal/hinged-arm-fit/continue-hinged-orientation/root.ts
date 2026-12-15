import type { IAutoMovieSeededChainFit } from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../../motion/evaluation/AutoMovieCoreMotionKinematics";

/**
 * Return copied facts only for this actual result with unchanged pose and
 * seed.
 */
export function root(
  result: IAutoMovieSeededChainFit &
    AutoMovieCoreMotionKinematics.IOrientationRooted,
): AutoMovieCoreMotionKinematics.IOrientationRoot | undefined {
  return result.rooted === undefined ? undefined : { ...result.rooted };
}

import type { IAutoMovieSeededChainFit } from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";

/**
 * Return copied facts only for this actual result with unchanged pose and
 * seed.
 */
export function root(
  result: IAutoMovieSeededChainFit &
    AutoMovieEngineMotionKinematics.IOrientationRooted,
): AutoMovieEngineMotionKinematics.IOrientationRoot | undefined {
  return result.rooted === undefined ? undefined : { ...result.rooted };
}

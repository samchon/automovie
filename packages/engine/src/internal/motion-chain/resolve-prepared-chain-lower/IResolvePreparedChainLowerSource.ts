import type { IAutoMovieSolvePreparedChainPlantProps } from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";

/**
 * One unchanged prepared parent frame and its clinical mappings.
 */
export interface IResolvePreparedChainLowerSource extends Pick<
  IAutoMovieSolvePreparedChainPlantProps,
  "prepared" | "jointAxes" | "restFrames"
> {
  /**
   * Optional basis owner of this exact unchanged rig and mappings.
   */
  rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig;
}

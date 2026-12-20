import type { IAutoMovieSolvePreparedChainPlantProps } from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../../motion/chain/AutoMovieGeometryMotionKinematics";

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
  rig?: AutoMovieGeometryMotionKinematics.IHingedChainFitRig;
}

import type { IAutoMovieSolvePreparedChainPlantProps } from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../../motion/evaluation/AutoMovieCoreMotionKinematics";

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
  rig?: AutoMovieCoreMotionKinematics.IHingedChainFitRig;
}

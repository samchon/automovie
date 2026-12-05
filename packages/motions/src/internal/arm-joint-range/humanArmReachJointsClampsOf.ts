import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { HUMAN_ARM_REACH_JOINTS_HAND } from "./HUMAN_ARM_REACH_JOINTS_HAND";
import { HUMAN_ARM_REACH_JOINTS_LOWER } from "./HUMAN_ARM_REACH_JOINTS_LOWER";
import { HUMAN_ARM_REACH_JOINTS_UPPER } from "./HUMAN_ARM_REACH_JOINTS_UPPER";
import type { IHumanArmReachJointsClamps } from "./IHumanArmReachJointsClamps";

/**
 * The rig's clamps of the arm's joints (`AutoMovieEngineKinematics.clampJointToSkeletonOf`).
 * Parameter body: The body.
 * Returns: The shoulder's, the forearm's and the hand's.
 */
export function humanArmReachJointsClampsOf(body: IAutoMovieMotionHumanBody): IHumanArmReachJointsClamps {
  return {
    upper: AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      HUMAN_ARM_REACH_JOINTS_UPPER,
      body.skeleton,
    ),
    lower: AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      HUMAN_ARM_REACH_JOINTS_LOWER,
      body.skeleton,
    ),
    hand: AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
      HUMAN_ARM_REACH_JOINTS_HAND,
      body.skeleton,
    ),
  };
}

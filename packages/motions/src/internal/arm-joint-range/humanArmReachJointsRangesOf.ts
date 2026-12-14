import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { HUMAN_ARM_REACH_JOINTS_HAND } from "./HUMAN_ARM_REACH_JOINTS_HAND";
import { HUMAN_ARM_REACH_JOINTS_LOWER } from "./HUMAN_ARM_REACH_JOINTS_LOWER";
import { HUMAN_ARM_REACH_JOINTS_UPPER } from "./HUMAN_ARM_REACH_JOINTS_UPPER";
import type { IHumanArmReachJointsRanges } from "./IHumanArmReachJointsRanges";

/**
 * The ranges of the arm's joints on a body, in the fit's frame.
 * Parameter body: The body.
 * Returns: The shoulder's, the forearm's and the hand's.
 */
export function humanArmReachJointsRangesOf(
  body: IAutoMovieMotionHumanBody,
): IHumanArmReachJointsRanges {
  return {
    upper: AutoMovieCoreKinematics.getConstraint(
      HUMAN_ARM_REACH_JOINTS_UPPER,
      body.bones[AutoMovieCoreBoneIndex.rightUpperArm]?.constraint ?? null,
    ),
    lower: AutoMovieCoreKinematics.getConstraint(
      HUMAN_ARM_REACH_JOINTS_LOWER,
      body.bones[AutoMovieCoreBoneIndex.rightLowerArm]?.constraint ?? null,
    ),
    hand: AutoMovieCoreKinematics.getConstraint(
      HUMAN_ARM_REACH_JOINTS_HAND,
      body.bones[AutoMovieCoreBoneIndex.rightHand]?.constraint ?? null,
    ),
  };
}

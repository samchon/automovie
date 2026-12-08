import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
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
    upper: AutoMovieEngineKinematics.getConstraint(
      HUMAN_ARM_REACH_JOINTS_UPPER,
      body.bones[AutoMovieEngineBoneIndex.rightUpperArm]?.constraint ?? null,
    ),
    lower: AutoMovieEngineKinematics.getConstraint(
      HUMAN_ARM_REACH_JOINTS_LOWER,
      body.bones[AutoMovieEngineBoneIndex.rightLowerArm]?.constraint ?? null,
    ),
    hand: AutoMovieEngineKinematics.getConstraint(
      HUMAN_ARM_REACH_JOINTS_HAND,
      body.bones[AutoMovieEngineBoneIndex.rightHand]?.constraint ?? null,
    ),
  };
}

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { HUMAN_ARM_REACH_JOINTS_HAND } from "./HUMAN_ARM_REACH_JOINTS_HAND";
import { HUMAN_ARM_REACH_JOINTS_LOWER } from "./HUMAN_ARM_REACH_JOINTS_LOWER";
import { HUMAN_ARM_REACH_JOINTS_UPPER } from "./HUMAN_ARM_REACH_JOINTS_UPPER";
import type { IHumanArmReachJointsRanges } from "./IHumanArmReachJointsRanges";

/*
 * The ranges of the arm's joints on a body, in the fit's frame.
 * Parameter body: The body.
 * Returns: The shoulder's, the forearm's and the hand's.
 */
export function humanArmReachJointsRangesOf(
  body: IAutoMovieMotionHumanBody,
): IHumanArmReachJointsRanges {
  function of(bone: AutoMovieHumanoidBone): IAutoMovieJointConstraint | null {
    return AutoMovieEngineKinematics.getConstraint(
      bone,
      body.bones[AutoMovieEngineBoneIndex[bone]]?.constraint ?? null,
    );
  }
  return {
    upper: of(HUMAN_ARM_REACH_JOINTS_UPPER),
    lower: of(HUMAN_ARM_REACH_JOINTS_LOWER),
    hand: of(HUMAN_ARM_REACH_JOINTS_HAND),
  };
}

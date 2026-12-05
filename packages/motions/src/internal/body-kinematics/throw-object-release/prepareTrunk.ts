import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { HUMAN_TRUNK_POSE_CHEST } from "../../trunk-pose/HUMAN_TRUNK_POSE_CHEST";
import { prepareHumanTrunkPoseIncline } from "../../trunk-pose/prepareHumanTrunkPoseIncline";

/**
 * The trunk's joints for a twist and a forward inclination.
 * Returns: The reader of the joints with the chest and the spine written, from
 * the posture's joints, the trunk's twist, degrees, positive toward the
 * performer's left, and the forward inclination, degrees.
 */
export function prepareTrunk(): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  twist: number,
  tilt: number,
) => IAutoMovieMotionHumanPosture["joints"] {
  const incline = prepareHumanTrunkPoseIncline();
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
    twist: number,
    tilt: number,
  ): IAutoMovieMotionHumanPosture["joints"] =>
    incline(
      {
        ...joints,
        chest: [0, 0, HUMAN_TRUNK_POSE_CHEST * twist],
        spine: [0, 0, (1 - HUMAN_TRUNK_POSE_CHEST) * twist],
      },
      tilt,
      0,
    ).joints;
}

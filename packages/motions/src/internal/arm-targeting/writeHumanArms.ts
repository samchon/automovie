import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A posture with the given arms written as joints and their goals removed.
 */
export function writeHumanArms(
  posture: IAutoMovieMotionHumanPosture,
  left: IAutoMovieMotionHumanArmClearance.IArm | undefined,
  right: IAutoMovieMotionHumanArmClearance.IArm | undefined,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
  if (left !== undefined) {
    joints.leftUpperArm = left.upper;
    joints.leftLowerArm = left.lower;
    joints.leftHand = left.hand;
  }
  if (right !== undefined) {
    joints.rightUpperArm = right.upper;
    joints.rightLowerArm = right.lower;
    joints.rightHand = right.hand;
  }
  const { leftArm, ...unleft } = posture.limbs;
  const kept: IAutoMovieMotionHumanPosture["limbs"] =
    left === undefined ? posture.limbs : unleft;
  const { rightArm, ...unright } = kept;
  return { ...posture, joints, limbs: right === undefined ? kept : unright };
}

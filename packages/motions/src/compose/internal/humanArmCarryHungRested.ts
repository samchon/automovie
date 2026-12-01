import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * A posture with a carry's rest written on its arm and the arm's goal removed:
 * the arm as the carry holds it at weight 0.
 * Parameter member: The carry.
 * Parameter posture: The posture.
 * Returns: The posture with the rest arm.
 */
export function humanArmCarryHungRested(
  member: IAutoMovieMotionHumanArmCarry.ICarry,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const side: AutoMovieHumanSide = member.side;
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  joints[`${side}UpperArm`] = member.rest.upper;
  joints[`${side}LowerArm`] = member.rest.lower;
  joints[`${side}Hand`] = member.rest.hand;
  delete limbs[`${side}Arm`];
  return { ...posture, joints, limbs };
}

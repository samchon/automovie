import type {
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmObservationLimbs } from "../arm-observation/prepareHumanArmObservationLimbs";

/**
 * A posture with a carry's rest written on its arm and the arm's goal removed:
 * the arm as the carry holds it at weight 0.
 * Parameter member: The carry.
 * Returns: The reader of the posture with the rest arm, at the posture.
 */
export function prepareHumanArmCarryHungRested(
  member: IAutoMovieMotionHumanArmCarry.ICarry,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const without: ReturnType<typeof prepareHumanArmObservationLimbs> =
    prepareHumanArmObservationLimbs(member.side);
  const { upper, lower, hand }: IAutoMovieMotionHumanArmAngles.IAngles =
    member.rest;
  return member.side === "left"
    ? (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        joints: {
          ...posture.joints,
          leftUpperArm: upper,
          leftLowerArm: lower,
          leftHand: hand,
        },
        limbs: without(posture.limbs),
      })
    : (
        posture: IAutoMovieMotionHumanPosture,
      ): IAutoMovieMotionHumanPosture => ({
        ...posture,
        joints: {
          ...posture.joints,
          rightUpperArm: upper,
          rightLowerArm: lower,
          rightHand: hand,
        },
        limbs: without(posture.limbs),
      });
}

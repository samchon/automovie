import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmObservationLimbs } from "../arm-observation/prepareHumanArmObservationLimbs";
import { prepareHumanArmPlayedDigits } from "./prepareHumanArmPlayedDigits";

/**
 * A posture with a planned arm written as joints and its hand's fingers as
 * the plan plays them; the arm's limb goal and the hand's digit goals are
 * removed, so no fit after the plan moves either.
 * Parameter side: The arm.
 * Returns: The posture's reader, at the posture before the arm, the arm's joints
 * and the hand's finger state.
 */
export function prepareHumanArmPlayedWritten(
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  digits: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieMotionHumanPosture {
  const left: boolean = side === "left";
  const without: ReturnType<typeof prepareHumanArmObservationLimbs> =
    prepareHumanArmObservationLimbs(side);
  // The other hand's digit goals are kept; this hand's are dropped.
  const others: ReturnType<typeof prepareHumanArmPlayedDigits> =
    prepareHumanArmPlayedDigits(left ? "right" : "left");
  return (
    posture: IAutoMovieMotionHumanPosture,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    digits: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieMotionHumanPosture => {
    const { digits: goals, ...rest }: IAutoMovieMotionHumanPosture = posture;
    const kept:
      | NonNullable<IAutoMovieMotionHumanPosture["digits"]>
      | undefined = others(goals);
    return {
      ...rest,
      joints: left
        ? {
            ...posture.joints,
            ...digits,
            leftUpperArm: arm.upper,
            leftLowerArm: arm.lower,
            leftHand: arm.hand,
          }
        : {
            ...posture.joints,
            ...digits,
            rightUpperArm: arm.upper,
            rightLowerArm: arm.lower,
            rightHand: arm.hand,
          },
      limbs: without(posture.limbs),
      ...(kept === undefined ? {} : { digits: kept }),
    };
  };
}

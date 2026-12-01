import type {
  AutoMovieHumanSide,
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { HUMAN_ARM_PLAYED_HAND_DIGITS } from "./HUMAN_ARM_PLAYED_HAND_DIGITS";

/*
 * A posture with a planned arm written as joints and its hand's fingers as
 * the plan plays them; the arm's limb goal and the hand's digit goals are
 * removed, so no fit after the plan moves either.
 * Parameter posture: The posture before the arm.
 * Parameter side: The arm.
 * Parameter arm: The arm's joints.
 * Parameter digits: The hand's finger state.
 * Returns: The posture.
 */
export function humanArmPlayedWritten(
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  digits: IAutoMovieMotionHumanPosture["joints"],
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
    ...digits,
  };
  joints[`${side}UpperArm`] = arm.upper;
  joints[`${side}LowerArm`] = arm.lower;
  joints[`${side}Hand`] = arm.hand;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  delete limbs[`${side}Arm`];
  const out: IAutoMovieMotionHumanPosture = { ...posture, joints, limbs };

  // The other hand's digit goals are kept; this hand's are dropped.
  const goals: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
  let kept: boolean = false;
  for (const digit of HUMAN_ARM_PLAYED_HAND_DIGITS[side === "left" ? "right" : "left"]) {
    const goal: IAutoMovieHumanDigitGoal | undefined =
      posture.digits?.[digit];
    if (goal === undefined) continue;
    goals[digit] = goal;
    kept = true;
  }
  if (kept) out.digits = goals;
  else delete out.digits;
  return out;
}

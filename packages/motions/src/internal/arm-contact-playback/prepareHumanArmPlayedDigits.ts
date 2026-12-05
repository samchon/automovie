import type {
  AutoMovieHumanSide,
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { HUMAN_ARM_PLAYED_HAND_DIGITS } from "./HUMAN_ARM_PLAYED_HAND_DIGITS";

/**
 * A hand's own digit goals among a posture's, or none where it has none.
 */
export function prepareHumanArmPlayedDigits(
  side: AutoMovieHumanSide,
): (
  digits: IAutoMovieMotionHumanPosture["digits"],
) => NonNullable<IAutoMovieMotionHumanPosture["digits"]> | undefined {
  const hand: (typeof HUMAN_ARM_PLAYED_HAND_DIGITS)["left"] =
    side === "left"
      ? HUMAN_ARM_PLAYED_HAND_DIGITS.left
      : HUMAN_ARM_PLAYED_HAND_DIGITS.right;
  return (
    digits: IAutoMovieMotionHumanPosture["digits"],
  ): NonNullable<IAutoMovieMotionHumanPosture["digits"]> | undefined => {
    if (digits === undefined) return undefined;
    const out: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    let found: boolean = false;
    for (const digit of hand) {
      const goal: IAutoMovieHumanDigitGoal | undefined = digits[digit];
      if (goal === undefined) continue;
      out[digit] = goal;
      found = true;
    }
    return found ? out : undefined;
  };
}

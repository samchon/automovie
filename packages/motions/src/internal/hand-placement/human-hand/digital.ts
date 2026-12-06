import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * Whether a surface lies on a digit's distal phalanx, so it moves with the
 * fingers rather than with the hand bone.
 * Parameter surface: The surface.
 * Returns: Whether it is a digit's tip or pad.
 */
export function digital(
  surface: IAutoMovieMotionHumanHand.Surface,
): surface is IAutoMovieMotionHumanHand.DigitSurface {
  switch (surface) {
    case "thumbTip":
    case "thumbPad":
    case "indexTip":
    case "indexPad":
    case "middleTip":
    case "middlePad":
    case "ringTip":
    case "ringPad":
    case "littleTip":
    case "littlePad":
      return true;
    case "palm":
    case "grip":
    case "fist":
    case "handBack":
    case "wrist":
      return false;
  }
}

import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import { DIGIT_SURFACES } from "./DIGIT_SURFACES";
import type { IDigitSurface } from "./IDigitSurface";

/** The record of an authored digit surface. */
export function surfaceOf(
  name: IAutoMovieMotionHumanHand.DigitSurface,
): IDigitSurface {
  return DIGIT_SURFACES[name];
}

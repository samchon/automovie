import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IDigitSurface } from "./IDigitSurface";
import { DIGIT_SURFACES } from "./DIGIT_SURFACES";

/** The record of an authored digit surface. */
export function surfaceOf(
  name: IAutoMovieMotionHumanHand.DigitSurface,
): IDigitSurface {
  return DIGIT_SURFACES[name];
}

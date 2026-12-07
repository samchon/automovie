import type { IAutoMovieHumanDigitGoal } from "@automovie/interface";

import type { Digits } from "./Digits";
import type { ISurface } from "./ISurface";

/**
 * A digit: its goal among a posture's, and its two surfaces.
 */
export interface IDigit {
  goal: (digits: Digits) => IAutoMovieHumanDigitGoal | undefined;
  tip: ISurface;
  pad: ISurface;
}

import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IDigit } from "./IDigit";

/**
 * A hand's digits in the deterministic order of the flat shape, and the blend
 * to it where every digit is fixed.
 */
export interface IDigits {
  list: IDigit[];
  blend: ((ratio: number) => IAutoMovieMotionHumanPosture["joints"]) | undefined;
}

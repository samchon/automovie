import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * The digit goals at one key's second.
 */
export interface IDigitKey {
  time: number;
  digits: NonNullable<IAutoMovieMotionHumanPosture["digits"]>;
}

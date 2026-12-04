import type {
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import * as implementation from "../internal/digit/humanHandDigitChain";

/**
 * A digit's chain: its sections square to its line and their frames carried
 * along it from the root, from the tip up.
 */
export namespace AutoMovieHumanHandDigitChain {
  /**
   * A digit's chain, its sections square to its line and their frames
   * carried along it from the root, from the tip up.
   */
  export function fingerOf(
    d: IAutoMovieHumanHandDigit,
    index: number,
    f: IAutoMovieHumanHandFinger,
    side: "left" | "right",
    sign: 1 | -1,
  ): IAutoMovieLoftChain {
    return implementation.fingerOf(d, index, f, side, sign);
  }
}

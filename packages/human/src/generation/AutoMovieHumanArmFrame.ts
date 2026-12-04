import type {
  IAutoMovieHumanArmFrame,
  IAutoMovieResult,
} from "@automovie/interface";

import * as implementation from "../internal/arm/humanArmFrame";

/**
 * Bone-relative material chart shared before arm or digit scalar constraints
 * are requested.
 */
export namespace AutoMovieHumanArmFrame {
  /**
   * Preserve the existing bone/share map and metre canonicalization without
   * preparing any section.
   */
  export function create(
    input: IAutoMovieHumanArmFrame.IInput,
  ): IAutoMovieResult<IAutoMovieHumanArmFrame.IOutput> {
    return implementation.create(input);
  }
}

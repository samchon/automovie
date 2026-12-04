import type {
  IAutoMovieHumanGlutealParent,
  IAutoMovieResult,
  IAutoMovieViewPart,
} from "@automovie/interface";

import * as implementation from "../internal/trunk/humanGlutealParent";

/** Source-native parent chords for a gluteal footprint; no emitted skin is read. */
export namespace AutoMovieHumanGlutealParent {
  /** Read one actual trunk without inventing an unrelated leg parent. */
  export function trunkOnly(
    part: IAutoMovieViewPart,
  ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent> {
    return implementation.trunkOnly(part);
  }

  /**
   * Prepare the actual trunk and same leg once; values and jets remain separate
   * capabilities.
   */
  export function create(
    trunk: IAutoMovieViewPart,
    leg: IAutoMovieHumanGlutealParent.ICreateLeg,
  ): IAutoMovieResult<IAutoMovieHumanGlutealParent.IParent> {
    return implementation.create(trunk, leg);
  }
}

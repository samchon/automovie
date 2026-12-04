import type {
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadMassSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import * as implementation from "../internal/head/humanHeadMassSource";

/**
 * Original mass outlines, fullness and placement, retaining the existing source
 * controls before any loft.
 */
export namespace AutoMovieHumanHeadMassSource {
  /**
   * Author one mass by explicitly preparing its fixed inputs and evaluating its
   * requested cranial power.
   */
  export function of(
    plan: IAutoMovieHumanHeadLayout,
    density: IAutoMovieHumanHeadMassSource.IDensity,
    faceExponent?: number,
    bottom?: number,
  ): IAutoMovieViewPart {
    return implementation.of(plan, density, faceExponent, bottom);
  }

  /**
   * Prepare the common axis, outlines and two lower named calipers once. Only
   * cranial fullness and its frontal point constraint vary with power. The
   * caller owns this immutable family; a changed layout, face exponent,
   * boundary or density requires another preparation, not a cross-trial cache.
   */
  export function prepare(
    plan: IAutoMovieHumanHeadLayout,
    density: IAutoMovieHumanHeadMassSource.IDensity,
    faceExponent?: number,
    bottom?: number,
  ): IAutoMovieHumanHeadMassSource.PrepareResult {
    return implementation.prepare(plan, density, faceExponent, bottom);
  }
}

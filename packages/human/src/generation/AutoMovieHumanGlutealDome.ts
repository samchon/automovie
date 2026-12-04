import type {
  IAutoMovieHumanGlutealDome,
  IAutoMovieHumanTrunkFeature,
} from "@automovie/interface";

import * as implementation from "../internal/trunk/humanGlutealDome";

/**
 * The gluteal mass: the profile swept over its footprint in the gluteal
 * frame, from the crotch ring (which it leaves untouched, so the legs keep
 * their ring) up to iliocristale, across from `MEDIAL` to `OUTER` of the half
 * width, so the cleft between the two buttocks stays the base's own.
 *
 * The profile, the side curve alone, is the trunk features' bump
 * (`AutoMovieHumanTrunkFeatureProfile.bump`) times the buttock point's
 * projection: under the buttock's crest the rear falls as the square of the
 * height (the fall over 100 mm stands 2.78 times that over 60 mm, and
 * (100/60)^2 is 2.78, measured over 52 people, generalization.md Trunk), and
 * the bump's fall near the rim is that square law's smooth form:
 * `(1 - rho^2)^3` falls as `rho^2` from the centre. The projection is what the
 * base's section lacks at the buttock point for the buttock's depth over the
 * hip breadth (ANSUR II).
 */
export namespace AutoMovieHumanGlutealDome {
  /** The apex's lateral share of the half width: the buttock point lies a little inside the mass's middle. Conventional, flagged. */
  export const LATERAL = implementation.LATERAL;

  /** The footprint's medial share of the half width. Conventional, flagged. */
  export const MEDIAL = implementation.MEDIAL;

  /** The footprint's outer share of the half width. Conventional, flagged. */
  export const OUTER = implementation.OUTER;

  /**
   * The dome as a feature.
   *
   * @param input The frame, footprint data and projection.
   * @returns The gluteal mass as a height field.
   */
  export function create(
    input: IAutoMovieHumanGlutealDome.IInput,
  ): IAutoMovieHumanTrunkFeature {
    return implementation.create(input);
  }
}

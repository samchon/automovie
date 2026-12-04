import type {
  IAutoMovieHumanScapularMass,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import * as implementation from "../internal/chest/humanScapularMass";

/**
 * The scapula and the muscles on it (supraspinatus, infraspinatus, teres)
 * standing on the back's rounded envelope: the blade lies on the ribs from the
 * second to the seventh rib, its medial border some way from the spinous line
 * and its lateral border at the posterior axillary fold (Gray 1918), so the
 * back between the two blades is the base's own flat. The mass is its own
 * piece in its own frame, centred on the back wall at the axilla's height,
 * its axis the wall's outward normal there, merged by a relief window whose
 * height is at least zero (`AutoMovieHumanSeamUnion.bump`), and the right
 * window is the left's reflection (rule J6).
 */
export namespace AutoMovieHumanScapularMass {
  /** The footprint's medial share of the half width: the blade's medial border. Conventional, flagged. */
  export const MEDIAL = implementation.MEDIAL;

  /** The footprint's outer share of the half width: the blade's lateral border at the posterior axillary fold. Conventional, flagged. */
  export const OUTER = implementation.OUTER;

  /** The footprint's reach below the centre, a share of the crotch-to-cervicale span: down to the inferior angle at the seventh rib. Conventional, flagged. */
  export const LOWER = implementation.LOWER;

  /** The footprint's reach above the centre, the same share basis: up to the superior angle at the second rib. Conventional, flagged. */
  export const UPPER = implementation.UPPER;

  /** The mass's projection over the envelope at its centre, mm. Conventional, flagged: no published skin relief of the blade is on the record. */
  export const PROJECTION = implementation.PROJECTION;

  /**
   * The left mass as a feature.
   *
   * @param input The centre, the wall's tangent and the sizes.
   * @returns The mass as a height field.
   */
  export function feature(
    input: IAutoMovieHumanScapularMass.IInput,
  ): IAutoMovieHumanTrunkFeature {
    return implementation.feature(input);
  }

  /**
   * Both masses' windows.
   *
   * @param input The centre, the wall's tangent and the sizes.
   * @returns The left and the right window.
   */
  export function create(
    input: IAutoMovieHumanScapularMass.IInput,
  ): IAutoMovieLoftRelief[] {
    return implementation.create(input);
  }
}

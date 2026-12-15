import type {
  IAutoMovieHumanScapularMass,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_SCAPULAR_MASS_LOWER } from "../../../internal/chest/scapular-mass/HUMAN_SCAPULAR_MASS_LOWER";
import { HUMAN_SCAPULAR_MASS_MEDIAL } from "../../../internal/chest/scapular-mass/HUMAN_SCAPULAR_MASS_MEDIAL";
import { HUMAN_SCAPULAR_MASS_OUTER } from "../../../internal/chest/scapular-mass/HUMAN_SCAPULAR_MASS_OUTER";
import { HUMAN_SCAPULAR_MASS_PROJECTION } from "../../../internal/chest/scapular-mass/HUMAN_SCAPULAR_MASS_PROJECTION";
import { HUMAN_SCAPULAR_MASS_UPPER } from "../../../internal/chest/scapular-mass/HUMAN_SCAPULAR_MASS_UPPER";
import { humanScapularMassCreate } from "../../../internal/chest/scapular-mass/humanScapularMassCreate";
import { humanScapularMassFeature } from "../../../internal/chest/scapular-mass/humanScapularMassFeature";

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
  export const MEDIAL = HUMAN_SCAPULAR_MASS_MEDIAL;

  /** The footprint's outer share of the half width: the blade's lateral border at the posterior axillary fold. Conventional, flagged. */
  export const OUTER = HUMAN_SCAPULAR_MASS_OUTER;

  /** The footprint's reach below the centre, a share of the crotch-to-cervicale span: down to the inferior angle at the seventh rib. Conventional, flagged. */
  export const LOWER = HUMAN_SCAPULAR_MASS_LOWER;

  /** The footprint's reach above the centre, the same share basis: up to the superior angle at the second rib. Conventional, flagged. */
  export const UPPER = HUMAN_SCAPULAR_MASS_UPPER;

  /** The mass's projection over the envelope at its centre, mm. Conventional, flagged: no published skin relief of the blade is on the record. */
  export const PROJECTION = HUMAN_SCAPULAR_MASS_PROJECTION;

  /**
   * The left mass as a feature.
   *
   * @param input The centre, the wall's tangent and the sizes.
   * @returns The mass as a height field.
   */
  export function feature(
    input: IAutoMovieHumanScapularMass.IInput,
  ): IAutoMovieHumanTrunkFeature {
    return humanScapularMassFeature(input);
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
    return humanScapularMassCreate(input);
  }
}

import type {
  IAutoMovieHumanBackProfile,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { HUMAN_BACK_PROFILE_COLUMN } from "../../../internal/shape-curves/back-profile/HUMAN_BACK_PROFILE_COLUMN";
import { HUMAN_BACK_PROFILE_SHAPE } from "../../../internal/shape-curves/back-profile/HUMAN_BACK_PROFILE_SHAPE";
import { humanBackProfileAt } from "../../../internal/shape-curves/back-profile/humanBackProfileAt";
import { humanBackProfileOf } from "../../../internal/shape-curves/back-profile/humanBackProfileOf";

/**
 * The back's median line in the side view: the skin over the spinous
 * processes from the vertebra prominens (cervicale, C7) down to the middle of
 * the posterior superior iliac spines' dimples (PSIS, the sacrum's level),
 * and on over the sacrum, as forward places at heights. The trunk's side view
 * stands every published depth on it: the front profile is the back plus the
 * depth at each knot.
 *
 * Source: the standard values of video rasterstereography in 800 subjectively
 * healthy German adults aged 21 to 60 (407 women, mean stature 1.67 m; 393
 * men, 1.80 m), Ohlendorf D. et al., "Standard values of the upper body
 * posture in healthy adults with special regard to age, sex and BMI", Sci Rep
 * 13:873 (2023), PMC9845304, by sex (means): the kyphosis angle between the
 * surface tangents at C7 and at the thoracolumbar inflection, the lordosis
 * angle between the tangents at that inflection and at the PSIS level, the
 * thoracic bending angle of the chord C7 to the kyphosis apex from the
 * vertical, and the trunk length D, the spatial distance C7 to the PSIS
 * middle ({@link SHAPE}).
 *
 * Derivation: each curve is a circular arc, the thoracic one from C7 through
 * the kyphosis apex (vertical tangent, most posterior) to the inflection, the
 * lumbar one from the inflection through the lordosis apex (vertical tangent,
 * most anterior) to the PSIS level. On a circular arc the chord to the point
 * of vertical tangent leans half the tangent's turn, so the tangent at C7
 * leans `alpha = 2 x thoracic bending` back from the vertical, the inflection's
 * `beta = kyphosis - alpha` forward, and the PSIS level's `gamma = lordosis -
 * beta` back. The model predicts the published lumbar bending angle (kyphosis
 * apex to lordosis apex) as `beta / 2` with no further input: 14.24 degrees
 * against the published 14.25 in women and 9.42 against 10.56 in men. The two
 * radii split by the column's own lengths, thoracic 28 cm over lumbar 18 cm
 * (Gray 1918, "The Vertebral Column as a Whole": arc lengths `R1 kyphosis :
 * R2 lordosis = 28 : 18`), and their scale makes the C7 to PSIS chord the
 * person's trunk length, the survey's mean for the sex scaled by stature over
 * the sample's mean stature.
 *
 * Limits: the kyphosis and lordosis are the person's posture inputs
 * (`kyphoticAngle`, `lordoticAngle`), but the thoracic bending angle and the
 * trunk length are one population's means for the sex, the length scaled by
 * stature (the survey's own kyphosis and lordosis means stay in
 * {@link SHAPE} as the record of that population); the inflection is C1
 * between the two arcs, so a spline through
 * {@link IProfile.knots} carries the curve at C2 with zero curvature there;
 * the sacral part of the column below the lumbosacral joint is left out of the
 * radii's split; below the PSIS level the line runs on along its tangent, the
 * sacrum's base under the gluteal masses.
 */
export namespace AutoMovieHumanBackProfile {
  /** Women and men, Ohlendorf et al. 2023, 21 to 60 years (means). */
  export const SHAPE = HUMAN_BACK_PROFILE_SHAPE;

  /**
   * The thoracic and lumbar columns' lengths, mm: Gray 1918's 28 cm and
   * 18 cm of a 71 cm male column; only their ratio is read.
   */
  export const COLUMN = HUMAN_BACK_PROFILE_COLUMN;

  /**
   * A person's back line from cervicale's height, stature, sex and posture
   * inputs: the kyphosis and lordosis angles are the person's
   * `kyphoticAngle` and `lordoticAngle` (DIERS surface tangents between the
   * inflections; their defaults are the Bioengineering 2022 Table 4 means,
   * `AutoMovieHumanBodyAnatomy`); the thoracic bending angle and the trunk
   * length stay the survey's for the sex ({@link SHAPE}). Premise: the
   * kyphosis exceeds twice the thoracic bending (the inflection leans
   * forward), and the lordosis exceeds that remainder.
   *
   * @param measures A person's resolved measures.
   */
  export function of(
    measures: IAutoMovieHumanBodyMeasures,
  ): IAutoMovieHumanBackProfile.IProfile {
    return humanBackProfileOf(measures);
  }

  /**
   * The back's forward place at a height, relative to cervicale's.
   *
   * @param measures A person's resolved measures.
   * @param height Height above the floor, mm.
   * @returns Forward place, mm, negative behind cervicale.
   */
  export function at(
    measures: IAutoMovieHumanBodyMeasures,
    height: number,
  ): number {
    return humanBackProfileAt(measures, height);
  }
}

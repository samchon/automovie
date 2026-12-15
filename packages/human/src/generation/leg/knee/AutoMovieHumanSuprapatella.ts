import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { HUMAN_SUPRAPATELLA_MIDPATELLA } from "../../../internal/leg/suprapatella/HUMAN_SUPRAPATELLA_MIDPATELLA";
import { HUMAN_SUPRAPATELLA_PATELLA_LENGTH } from "../../../internal/leg/suprapatella/HUMAN_SUPRAPATELLA_PATELLA_LENGTH";
import { humanSuprapatellaHeight } from "../../../internal/leg/suprapatella/humanSuprapatellaHeight";

/**
 * The suprapatella's height: the patella's superior point above the floor,
 * the site of ANSUR II's lower thigh circumference
 * (`IAutoMovieHumanBodyAnatomy.lowerThighCircumference`).
 *
 * Derivation: the suprapatella stands half the patella's length above
 * mid-patella. Mid-patella stands at ANSUR II's share of stature, 0.276 in
 * women and 0.278 in men (midpatella height 449.0 and 488.4 mm,
 * `docs/sources/ansur-ii.md`). The patella's length, its superior to its
 * inferior pole, is 38.83 mm (SD 3.47) over 168 dry adult patellae (Kafa B.
 * et al., "Evaluation of patella anatomy for total knee arthroplasty
 * approaches", Cureus 16(5):e59852, 2024, PMC11157160, CC BY); the other
 * studies that paper tabulates run from 35.7 to 46.1 mm.
 *
 * Limits: one patella length for every person, sexes pooled and dry bone
 * (the skin over the superior pole adds little); mid-patella by its mean
 * share rather than the person's own height, which no input takes.
 */
export namespace AutoMovieHumanSuprapatella {
  /** Mid-patella height per stature, women and men, ANSUR II (means). */
  export const MIDPATELLA = HUMAN_SUPRAPATELLA_MIDPATELLA;

  /** The patella's length, superior to inferior pole, mm (Kafa et al. 2024, mean of 168). */
  export const PATELLA_LENGTH = HUMAN_SUPRAPATELLA_PATELLA_LENGTH;

  /**
   * The suprapatella's height above the floor.
   *
   * @param measures A person's resolved measures, for stature and sex.
   * @returns Height, mm.
   */
  export function height(measures: IAutoMovieHumanBodyMeasures): number {
    return humanSuprapatellaHeight(measures);
  }
}

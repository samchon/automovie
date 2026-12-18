import type {
  AutoMovieHumanSex,
  IAutoMovieHumanEar,
} from "@automovie/interface";

import { HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH } from "../../../internal/head/ear-place/HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH";
import { humanEarPlaceAboveTragion } from "../../../internal/head/ear-place/humanEarPlaceAboveTragion";

/**
 * The ear's place on the head: how far the auricle's top stands above the
 * tragion, which with the tragion's own height (`AutoMovieHumanHeadArcs.tragionDrop`)
 * places the ear.
 *
 * Source: ANSUR 1988 (Gordon et al. 1989; 2,208 women and 1,774 men) takes the
 * ear length above tragion with the ear length; the line by sex: 6.96 + 0.3645
 * L in women and 8.12 + 0.3673 L in men, R2 0.34 and 0.40, residual SD 1.9 mm;
 * the means are 28.7 (2.3) and 31.9 (2.5) mm.
 * The retained ANSUR survey and the public Cho CT ear length use distinct
 * protocols; this file does not establish their orientation equivalence.
 */
export namespace AutoMovieHumanEarPlace {
  /** The line on the ear length, women and men, mm. */
  export const ABOVE_TRAGION_ON_LENGTH = HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH;

  /**
   * The ear's top above the tragion.
   *
   * @param ear The ear's measures.
   * @param sex The person's sex.
   * @returns Height of the auricle's top over the tragion, mm.
   */
  export function aboveTragion(
    ear: IAutoMovieHumanEar,
    sex: AutoMovieHumanSex,
  ): number {
    return humanEarPlaceAboveTragion(ear, sex);
  }
}

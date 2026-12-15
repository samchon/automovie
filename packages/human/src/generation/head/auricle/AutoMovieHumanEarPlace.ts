import type {
  AutoMovieHumanSex,
  IAutoMovieHumanEar,
  IAutoMovieHumanEarPlace,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import { HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH } from "../../../internal/head/ear-place/HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH";
import { HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION } from "../../../internal/head/ear-place/HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION";
import { HUMAN_EAR_PLACE_FORWARD } from "../../../internal/head/ear-place/HUMAN_EAR_PLACE_FORWARD";
import { humanEarPlaceAboveTragion } from "../../../internal/head/ear-place/humanEarPlaceAboveTragion";
import { humanEarPlaceConcha } from "../../../internal/head/ear-place/humanEarPlaceConcha";
import { humanEarPlaceForward } from "../../../internal/head/ear-place/humanEarPlaceForward";

/**
 * The ear's place on the head: how far the auricle's top stands above the
 * tragion, which with the tragion's own height (`AutoMovieHumanHeadArcs.tragionDrop`)
 * places the ear, replacing the head prior's observed `ear.drop`; its
 * fore-aft place ({@link FORWARD}, for `ear.forward`) and the concha's depth
 * ({@link CONCHA_ON_PROTRUSION}) are reference estimates.
 *
 * Source: ANSUR 1988 (Gordon et al. 1989; 2,208 women and 1,774 men) takes the
 * ear length above tragion with the ear length; the line by sex
 * (`test_human_survey_head_arcs`): 6.96 + 0.3645 L in women and 8.12 + 0.3673
 * L in men, R2 0.34 and 0.40, residual SD 1.9 mm; the means are 28.7 (2.3)
 * and 31.9 (2.5) mm.
 * The retained ANSUR survey and the public Cho CT ear length use distinct
 * protocols; this file does not establish their orientation equivalence.
 * HeadLane and its source observer use aboveTragion. The current EarFrame
 * no longer reads FORWARD; forward and concha have no production caller.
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

  /**
   * The ear's fore-aft place at the tragion's height, forward of the skull's
   * centre (the midpoint of the midline's front and back where they stand
   * farthest apart) per head length: the rim's most anterior point and the
   * mean of the rim's points. Estimated from the private reference set; no
   * published source found: `test_human_estimate_nasion_ear` reads -0.0996
   * (SD 0.0068) and -0.1406 (SD 0.0215) on eight ears of four people.
   */
  export const FORWARD = HUMAN_EAR_PLACE_FORWARD;

  /**
   * The concha's depth inside the rim per ear protrusion. Estimated from the
   * private reference set; no published source found:
   * `test_human_estimate_face_detail` reads 1.058 (SD 0.096) on eight ears.
   */
  export const CONCHA_ON_PROTRUSION = HUMAN_EAR_PLACE_CONCHA_ON_PROTRUSION;

  /**
   * The ear's fore-aft place at the tragion's height.
   *
   * @param head The head's measures, for its length.
   * @returns The rim's front and centre forward of the skull's centre, mm (negative behind it).
   */
  export function forward(
    head: IAutoMovieHumanHeadIdentity,
  ): IAutoMovieHumanEarPlace.IForwardResult {
    return humanEarPlaceForward(head);
  }

  /**
   * The concha's depth inside the rim.
   *
   * @param ear The ear's measures.
   * @returns Depth from the rim inward, mm.
   */
  export function concha(ear: IAutoMovieHumanEar): number {
    return humanEarPlaceConcha(ear);
  }
}

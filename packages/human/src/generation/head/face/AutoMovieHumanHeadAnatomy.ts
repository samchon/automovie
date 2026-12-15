import type {
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HUMAN_HEAD_ANATOMY_EAR } from "../../../internal/head/head-anatomy/HUMAN_HEAD_ANATOMY_EAR";
import { HUMAN_HEAD_ANATOMY_FACE } from "../../../internal/head/head-anatomy/HUMAN_HEAD_ANATOMY_FACE";
import { HUMAN_HEAD_ANATOMY_FACE_WIDTH_ON_STATURE } from "../../../internal/head/head-anatomy/HUMAN_HEAD_ANATOMY_FACE_WIDTH_ON_STATURE";
import { HUMAN_HEAD_ANATOMY_HEAD_BREADTH_ON_STATURE } from "../../../internal/head/head-anatomy/HUMAN_HEAD_ANATOMY_HEAD_BREADTH_ON_STATURE";
import { HUMAN_HEAD_ANATOMY_HEAD_CIRCUMFERENCE_ON_STATURE } from "../../../internal/head/head-anatomy/HUMAN_HEAD_ANATOMY_HEAD_CIRCUMFERENCE_ON_STATURE";
import { HUMAN_HEAD_ANATOMY_HEAD_LENGTH_ON_STATURE } from "../../../internal/head/head-anatomy/HUMAN_HEAD_ANATOMY_HEAD_LENGTH_ON_STATURE";
import { HUMAN_HEAD_ANATOMY_STATURE_OVER_HEAD_HEIGHT } from "../../../internal/head/head-anatomy/HUMAN_HEAD_ANATOMY_STATURE_OVER_HEAD_HEIGHT";
import { humanHeadAnatomyResolve } from "../../../internal/head/head-anatomy/humanHeadAnatomyResolve";

/**
 * The head's measures, each the person's own or the adult survey default of
 * the person's sex and stature.
 *
 * A vault dimension follows stature by ANSUR II's lines (head length, breadth
 * and circumference, bizygomatic breadth); a facial distance takes the 3D
 * Facial Norms adult mean of its sex (Weinberg et al. 2016, ages 20 to 40
 * pooled, `docs/sources/weinberg-2016-3d-facial-norms.md`), the eye's height
 * the Caucasian adults of Gao et al. 2025, the jaw's range of motion the
 * 18-year values of Verkouteren et al. 2022, the auricle the Korean adults of
 * Cho et al. 2025, and head height stature over 8.0, the late-adolescent
 * ratio of Snyder et al. 1977 that the field documents. Facial distances
 * follow stature too weakly in these surveys (R2 0.02 to 0.14) for a line to
 * carry more than the sex's mean.
 */
export namespace AutoMovieHumanHeadAnatomy {
  /**
   * Every head measure of a person, supplied or derived.
   *
   * @param params Public input.
   * @returns The complete head identity, millimetres and the dimensionless index.
   */
  export function resolve(
    params: IAutoMovieHumanParameters,
  ): IAutoMovieHumanHeadIdentity {
    return humanHeadAnatomyResolve(params);
  }

  /** Head length g-op on stature, mm; ANSUR II, women then men. */
  export const HEAD_LENGTH_ON_STATURE = HUMAN_HEAD_ANATOMY_HEAD_LENGTH_ON_STATURE;

  /** Head breadth eu-eu on stature, mm; ANSUR II. */
  export const HEAD_BREADTH_ON_STATURE = HUMAN_HEAD_ANATOMY_HEAD_BREADTH_ON_STATURE;

  /** Head circumference on stature, mm; ANSUR II. */
  export const HEAD_CIRCUMFERENCE_ON_STATURE = HUMAN_HEAD_ANATOMY_HEAD_CIRCUMFERENCE_ON_STATURE;

  /** Bizygomatic breadth zy-zy on stature, mm; ANSUR II. */
  export const FACE_WIDTH_ON_STATURE = HUMAN_HEAD_ANATOMY_FACE_WIDTH_ON_STATURE;

  /** Stature over menton-vertex head height in late adolescence (Snyder et al. 1977, UM-HSRI-77-17). */
  export const STATURE_OVER_HEAD_HEIGHT = HUMAN_HEAD_ANATOMY_STATURE_OVER_HEAD_HEIGHT;

  /** Adult means by sex, women then men, mm. */
  export const FACE = HUMAN_HEAD_ANATOMY_FACE;

  /** Auricle means by sex, mm; Cho et al. 2025, both sides averaged: length, breadth and protrusion at the tragal level. */
  export const EAR = HUMAN_HEAD_ANATOMY_EAR;
}

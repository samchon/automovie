import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { HUMAN_EYE_LAW_PUBLISHED_PARAMS } from "../../internal/head/eye-law/HUMAN_EYE_LAW_PUBLISHED_PARAMS";
import type { IHumanEyeLawInput } from "../../internal/head/eye-law/IHumanEyeLawInput";
import type { IHumanEyeLawParams } from "../../internal/head/eye-law/IHumanEyeLawParams";
import { humanEyeLawCanthi } from "../../internal/head/eye-law/humanEyeLawCanthi";
import { humanEyeLawMargin } from "../../internal/head/eye-law/humanEyeLawMargin";
import { humanEyeLawPoint } from "../../internal/head/eye-law/humanEyeLawPoint";
import { humanEyeLawRadius } from "../../internal/head/eye-law/humanEyeLawRadius";

/**
 * Palpebral fissure margin, canthus placement, blink closure, and lid-shell
 * radius law delegating to the specimen-agnostic parameterized builders under
 * `internal/head/eye-law`.
 */
export namespace AutoMovieHumanF1EyeLaw {
  /** A point of the level frontal eye frame, mm: `[temporal, up]`. */
  export type P2 = AutoMovieVector2Tuple;

  /** Subject-specific eye dimensions in the level frontal eye frame. */
  export type IEye = IHumanEyeLawInput;

  /** Injectable population contour and biometry parameters. */
  export type IParams = IHumanEyeLawParams;

  /** Medial canthus vertical drop below pupil centre, mm (`Source`: van den Bosch et al. 1999). */
  export const MEDIAL_CANTHUS_DROP_MM: number =
    HUMAN_EYE_LAW_PUBLISHED_PARAMS.medialCanthusDropMm;

  /** Evaluate the palpebral margin radial distance from pupil centre at `degrees`, mm. */
  export function margin(
    eye: IEye,
    degrees: number,
    blink?: number,
    params?: IParams,
  ): number {
    return humanEyeLawMargin(eye, degrees, blink, params);
  }

  /** Evaluate a palpebral margin point in the level frontal eye frame, mm. */
  export function point(
    eye: IEye,
    degrees: number,
    blink?: number,
    params?: IParams,
  ): P2 {
    return humanEyeLawPoint(eye, degrees, blink, params);
  }

  /** Compute medial and lateral canthus coordinates in the level frontal eye frame, mm. */
  export function canthi(eye: IEye, params?: IParams): [P2, P2] {
    return humanEyeLawCanthi(eye, params);
  }

  /** Outer palpebral shell radius about the eyeball centre, mm. */
  export function radius(
    globe?: number,
    lid?: number,
    params?: IParams,
  ): number {
    return humanEyeLawRadius(globe, lid, params);
  }
}

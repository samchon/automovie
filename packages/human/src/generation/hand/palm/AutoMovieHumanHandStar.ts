import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandStar,
  IAutoMovieHumanHandStarField,
} from "@automovie/interface";

import { humanHandStar } from "../../../internal/hand/hand-star/humanHandStar";
import { humanHandStarPreparePalm } from "../../../internal/hand/hand-star/humanHandStarPreparePalm";
import { humanHandStarStarPoint } from "../../../internal/hand/hand-star/humanHandStarStarPoint";
import { humanHandStarWholeSkin } from "../../../internal/hand/hand-star/humanHandStarWholeSkin";

/**
 * The hand's skin as radii about inner points along the hand: the star fields
 * of the heel and palm (harmonics of the skin's radius, in the section's own
 * half extents), the web valleys drawn into the palm, and the knuckle line the
 * finger roots follow.
 */
export namespace AutoMovieHumanHandStar {
  /** Compile a star. */
  export function star(
    field: IAutoMovieHumanArmPrior.IStar,
  ): IAutoMovieHumanHandStarField {
    return humanHandStar(field);
  }

  /** A star's `[b, c]` at a station and polar angle, held past its ends. */
  export function starPoint(
    field: IAutoMovieHumanHandStarField,
    a: number,
    theta: number,
  ): IAutoMovieHumanHandStar.StarPointResult {
    return humanHandStarStarPoint(field, a, theta);
  }

  /** Heel skin at a station and angle. */
  export function wholeSkin(
    field: IAutoMovieHumanHandStarField,
    a: number,
    theta: number,
  ): AutoMovieVector3Tuple {
    return humanHandStarWholeSkin(field, a, theta);
  }

  /** Palm readers from the thumb's branch to the finger roots. */
  export interface IPalm {
    /** The span from the thumb's branch to the central finger root, mm. */
    span: number;

    /** The skin at a station and phase. */
    skin: (a: number, theta: number) => AutoMovieVector3Tuple;

    /** The skin at a share of the palm's span and phase. */
    point: (u: number, theta: number) => AutoMovieVector3Tuple;
  }

  /** Prepare the palm's knuckle line and its web valleys. */
  export function preparePalm(field: IAutoMovieHumanHandStarField): IPalm {
    return humanHandStarPreparePalm(field);
  }
}

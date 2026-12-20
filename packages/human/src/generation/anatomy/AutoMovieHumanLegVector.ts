import {
  AutoMovieGeometryCurveMath64,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanLegVectorRotate } from "../../internal/leg/leg-vector/humanLegVectorRotate";

/**
 * The small vector and easing mathematics the leg's pieces share: points and
 * directions in the body frame as triples of millimetres, and the smooth steps
 * that start and end without velocity.
 */
export namespace AutoMovieHumanLegVector {
  /** Difference `a - b`. */
  export function sub(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.sub(a, b);
  }

  /** Dot product. */
  export function dot(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): number {
    return AutoMovieGeometrySolidVector.dot(a, b);
  }

  /** Linear interpolation `a + (b - a) t`. */
  export function lerp(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometryCurveMath64.mix(a, b, t);
  }

  /** A vector turned about a unit axis by an angle (Rodrigues' formula). */
  export function rotate(
    v: AutoMovieVector3Tuple,
    axis: AutoMovieVector3Tuple,
    angle: number,
  ): AutoMovieVector3Tuple {
    return humanLegVectorRotate(v, axis, angle);
  }
}

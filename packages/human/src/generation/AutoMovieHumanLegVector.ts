import type { AutoMovieVector3Tuple } from "@automovie/interface";

import * as implementation from "../internal/leg/humanLegVector";

/**
 * The small vector and easing mathematics the leg's pieces share: points and
 * directions in the body frame as triples of millimetres, and the smooth steps
 * that start and end without velocity.
 */
export namespace AutoMovieHumanLegVector {
  /** Difference `a - b` of any three-component lists. */
  export function sub(
    a: readonly number[],
    b: readonly number[],
  ): AutoMovieVector3Tuple {
    return implementation.sub(a, b);
  }

  /** Dot product. */
  export function dot(a: readonly number[], b: readonly number[]): number {
    return implementation.dot(a, b);
  }

  /** Linear interpolation `a + (b - a) t`. */
  export function lerp(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ): AutoMovieVector3Tuple {
    return implementation.lerp(a, b, t);
  }

  /** A vector turned about a unit axis by an angle (Rodrigues' formula). */
  export function rotate(
    v: AutoMovieVector3Tuple,
    axis: AutoMovieVector3Tuple,
    angle: number,
  ): AutoMovieVector3Tuple {
    return implementation.rotate(v, axis, angle);
  }
}

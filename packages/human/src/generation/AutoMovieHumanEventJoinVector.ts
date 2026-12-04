import type { AutoMovieVector3Tuple } from "@automovie/interface";

import * as implementation from "../internal/root-attachment/humanEventJoinVector";

/**
 * The vector arithmetic of the event join: points and directions as triples of
 * millimetres, and the clamped smoothstep its fades use.
 */
export namespace AutoMovieHumanEventJoinVector {
  /** Difference. */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return implementation.sub(a, b);
  }

  /** Sum. */
  export function add(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return implementation.add(a, b);
  }

  /** Scalar multiple. */
  export function scale(
    a: AutoMovieVector3Tuple,
    s: number,
  ): AutoMovieVector3Tuple {
    return implementation.scale(a, s);
  }

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return implementation.dot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return implementation.cross(a, b);
  }

  /** Euclidean length. */
  export function norm(a: AutoMovieVector3Tuple): number {
    return implementation.norm(a);
  }

  /** Unit vector. */
  export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return implementation.unit(a);
  }
}

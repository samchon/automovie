import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootGeometry,
} from "@automovie/interface";

import * as implementation from "../internal/foot/humanFootGeometry";

/**
 * Vector and scalar helpers the foot's pieces share, so no piece carries its
 * own copy: points and directions in millimetres, the left foot's frame.
 */
export namespace AutoMovieHumanFootGeometry {
  /** A whole turn. */
  export const TWO_PI = implementation.TWO_PI;

  /** A phase in [0, 2pi). */
  export function wrap(t: number): number {
    return implementation.wrap(t);
  }

  /** A point on a side: z turned over on the right. */
  export function sided(
    p: Readonly<AutoMovieVector3Tuple>,
    sign: 1 | -1,
  ): AutoMovieVector3Tuple {
    return implementation.sided(p, sign);
  }

  /** Smooth minimum with softness k. */
  export function softMin(a: number, b: number, k: number): number {
    return implementation.softMin(a, b, k);
  }

  /** Distance from a point to a segment. */
  export function segmentDistance(
    p: AutoMovieVector3Tuple,
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return implementation.segmentDistance(p, a, b);
  }

  /** `a + (b - a) f`. */
  export function lerp(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    f: number,
  ): AutoMovieVector3Tuple {
    return implementation.lerp(a, b, f);
  }

  /** `a + b`. */
  export function plus(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return implementation.plus(a, b);
  }

  /** `a - b`. */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return implementation.sub(a, b);
  }

  /** `a s`. */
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

  /** Unit vector; zero stays zero. */
  export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return implementation.unit(a);
  }

  /**
   * The least length in `[from, to]` where a condition, false before and true
   * after, first holds: a scan of {@link ROOT_SCAN} intervals brackets it and
   * bisection closes the bracket, so the answer moves continuously with the
   * inputs (a search stepped to a grid flips with them).
   *
   * @param holds The condition.
   * @param from Start of the range.
   * @param to End of the range.
   * @param fallback The answer when it never holds.
   */
  export function root(
    holds: IAutoMovieHumanFootGeometry.RootHolds,
    from: number,
    to: number,
    fallback: number,
  ): number {
    return implementation.root(holds, from, to, fallback);
  }
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { add as addTuple } from "../../internal/vectors/tuple3/add";
import { combine as combineTuple } from "../../internal/vectors/tuple3/combine";
import { cross as crossTuple } from "../../internal/vectors/tuple3/cross";
import { distance as distanceTuple } from "../../internal/vectors/tuple3/distance";
import { dot as dotTuple } from "../../internal/vectors/tuple3/dot";
import { norm as normTuple } from "../../internal/vectors/tuple3/norm";
import { rotate as rotateTuple } from "../../internal/vectors/tuple3/rotate";
import { prepareSolve3 as prepareSolve3Tuple } from "../../internal/vectors/tuple3/prepareSolve3";
import { scale as scaleTuple } from "../../internal/vectors/tuple3/scale";
import { solve2 as solve2Tuple } from "../../internal/vectors/tuple3/solve2";
import { solve3 as solve3Tuple } from "../../internal/vectors/tuple3/solve3";
import { sub as subTuple } from "../../internal/vectors/tuple3/sub";
import { sum as sumTuple } from "../../internal/vectors/tuple3/sum";
import { unit as unitTuple } from "../../internal/vectors/tuple3/unit";

/**
 * The vector algebra the solid operators share: world vectors in millimetres as
 * fixed triples, and the 3 by 3 and 2 by 2 linear solves their Newton steps
 * take.
 *
 * Inputs are read without mutation; vector results are fresh tuples. The fixed
 * 2 by 2 and 3 by 3 solves use Cramer's rule, and the general solve uses
 * partial-pivot Gaussian elimination. Their relative rejection tests identify
 * numerically small determinants or pivots, not exact rank or a certified error
 * bound. Callers supply finite, consistently scaled values whose intermediate
 * products remain representable, and decide what a null solve means for the
 * contact or chart they are constructing.
 */
export namespace AutoMovieGeometrySolidVector {
  /**
   * The sum of two vectors.
   *
   * @param a First vector.
   * @param b Second vector.
   * @returns `a + b`.
   */
  export function add(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return addTuple(a, b);
  }

  /**
   * The difference of two vectors.
   *
   * @param a First vector.
   * @param b Second vector.
   * @returns `a - b`.
   */
  export function sub(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return subTuple(a, b);
  }

  /**
   * A vector times a scalar.
   *
   * @param a The vector.
   * @param k The scalar.
   * @returns `k a`.
   */
  export function scale(
    a: Readonly<AutoMovieVector3Tuple>,
    k: number,
  ): AutoMovieVector3Tuple {
    return scaleTuple(a, k);
  }

  /**
   * A weighted sum of vectors, `sum_i k_i a_i`.
   *
   * @param terms Pairs of weight and vector.
   * @returns The sum; the zero vector for no terms.
   */
  export function combine(
    terms: readonly (readonly [number, Readonly<AutoMovieVector3Tuple>])[],
  ): AutoMovieVector3Tuple {
    return combineTuple(terms);
  }

  /**
   * The dot product.
   *
   * @param a First vector.
   * @param b Second vector.
   * @returns `a . b`.
   */
  export function dot(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): number {
    return dotTuple(a, b);
  }

  /**
   * The cross product.
   *
   * @param a First vector.
   * @param b Second vector.
   * @returns `a x b`.
   */
  export function cross(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return crossTuple(a, b);
  }

  /**
   * A vector turned about a unit axis by Rodrigues' formula, `a cos θ + (k x
   * a) sin θ + k (k · a)(1 - cos θ)`.
   *
   * @param a The vector.
   * @param axis The unit axis `k`; a vector along it is left unchanged.
   * @param angle The right-handed turn `θ` about the axis, in radians.
   * @returns The turned vector.
   */
  export function rotate(
    a: Readonly<AutoMovieVector3Tuple>,
    axis: Readonly<AutoMovieVector3Tuple>,
    angle: number,
  ): AutoMovieVector3Tuple {
    return rotateTuple(a, axis, angle);
  }

  /**
   * The sum of any number of vectors.
   *
   * @param vectors The vectors.
   * @returns Their sum; the zero vector for none.
   */
  export function sum(
    ...vectors: readonly Readonly<AutoMovieVector3Tuple>[]
  ): AutoMovieVector3Tuple {
    return sumTuple(...vectors);
  }

  /**
   * The distance between two points.
   *
   * @param a First point.
   * @param b Second point.
   * @returns `|a - b|`.
   */
  export function distance(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): number {
    return distanceTuple(a, b);
  }

  /**
   * The Euclidean length.
   *
   * @param a The vector.
   * @returns `|a|`.
   */
  export function norm(a: Readonly<AutoMovieVector3Tuple>): number {
    return normTuple(a);
  }

  /**
   * The unit vector along a vector.
   *
   * @param a The vector. The unit-length result requires a representable
   *   positive norm; this routine does not apply max-component scaling for
   *   extreme inputs.
   * @returns `a / |a|` when the computed norm is positive, otherwise null.
   */
  export function unit(
    a: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple | null {
    return unitTuple(a);
  }

  /**
   * Prepare repeated solutions of `[c0 c1 c2] x = b` for fixed columns.
   *
   * @param c0 First column.
   * @param c1 Second column.
   * @param c2 Third column.
   * @returns A solver for each right-hand side, or null under the same
   *   determinant bound as `solve3`. The solver keeps a copy of the columns.
   */
  export function prepareSolve3(
    c0: Readonly<AutoMovieVector3Tuple>,
    c1: Readonly<AutoMovieVector3Tuple>,
    c2: Readonly<AutoMovieVector3Tuple>,
  ): ((b: Readonly<AutoMovieVector3Tuple>) => AutoMovieVector3Tuple) | null {
    return prepareSolve3Tuple(c0, c1, c2);
  }

  /**
   * The solution of `[c0 c1 c2] x = b`, the matrix given by its columns, by
   * Cramer's rule.
   *
   * @param c0 First column.
   * @param c1 Second column.
   * @param c2 Third column.
   * @param b Right-hand side.
   * @returns `x`, or null when the determinant is no greater than its own
   *   rounding, taken from the columns' lengths (the columns are coplanar).
   */
  export function solve3(
    c0: Readonly<AutoMovieVector3Tuple>,
    c1: Readonly<AutoMovieVector3Tuple>,
    c2: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple | null {
    return solve3Tuple(c0, c1, c2, b);
  }

  /**
   * The solution of the symmetric or general 2 by 2 system `[[a, b], [c, d]] x
   * = r` by Cramer's rule.
   *
   * @param a Row 1, column 1.
   * @param b Row 1, column 2.
   * @param c Row 2, column 1.
   * @param d Row 2, column 2.
   * @param r Right-hand side.
   * @returns `x`, or null when the determinant is no greater than its own
   *   rounding, taken from `|a d| + |b c|`.
   */
  export function solve2(
    a: number,
    b: number,
    c: number,
    d: number,
    r: readonly [number, number],
  ): [number, number] | null {
    return solve2Tuple(a, b, c, d, r);
  }
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import * as addModule from "../../internal/vectors/tuple3/add";
import * as combineModule from "../../internal/vectors/tuple3/combine";
import * as crossModule from "../../internal/vectors/tuple3/cross";
import * as distanceModule from "../../internal/vectors/tuple3/distance";
import * as dotModule from "../../internal/vectors/tuple3/dot";
import * as normModule from "../../internal/vectors/tuple3/norm";
import * as prepareSolve3Module from "../../internal/vectors/tuple3/prepareSolve3";
import * as rotateModule from "../../internal/vectors/tuple3/rotate";
import * as scaleModule from "../../internal/vectors/tuple3/scale";
import * as solve2Module from "../../internal/vectors/tuple3/solve2";
import * as solve3Module from "../../internal/vectors/tuple3/solve3";
import * as subModule from "../../internal/vectors/tuple3/sub";
import * as sumModule from "../../internal/vectors/tuple3/sum";
import * as unitModule from "../../internal/vectors/tuple3/unit";

/**
 * The vector algebra the solid operators share: vectors as fixed triples in the
 * unit of the caller, and the 3 by 3 and 2 by 2 linear solves their Newton
 * steps take.
 *
 * Inputs are read without mutation; vector results are fresh tuples. The solves
 * use Cramer's rule. Where a row is very large or very small, they first scale
 * rows and columns by powers of two. They return null when the determinant is
 * no greater than its own rounding, which bounds neither the exact rank nor the
 * error of a solution. The caller decides what null means for the contact or
 * chart it is constructing.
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
    return addModule.add(a, b);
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
    return subModule.sub(a, b);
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
    return scaleModule.scale(a, k);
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
    return combineModule.combine(terms);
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
    return dotModule.dot(a, b);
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
    return crossModule.cross(a, b);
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
    return rotateModule.rotate(a, axis, angle);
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
    return sumModule.sum(...vectors);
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
    return distanceModule.distance(a, b);
  }

  /**
   * The Euclidean length.
   *
   * @param a The vector.
   * @returns `|a|`.
   */
  export function norm(a: Readonly<AutoMovieVector3Tuple>): number {
    return normModule.norm(a);
  }

  /**
   * The unit vector along a vector.
   *
   * @param a A finite vector, including one whose length exceeds binary64.
   * @returns The unit direction, or null for the zero vector.
   */
  export function unit(
    a: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple | null {
    return unitModule.unit(a);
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
    return prepareSolve3Module.prepareSolve3(c0, c1, c2);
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
   *   rounding, taken from the columns' lengths. The columns are then coplanar
   *   or too near to it to tell.
   */
  export function solve3(
    c0: Readonly<AutoMovieVector3Tuple>,
    c1: Readonly<AutoMovieVector3Tuple>,
    c2: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple | null {
    return solve3Module.solve3(c0, c1, c2, b);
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
    return solve2Module.solve2(a, b, c, d, r);
  }
}

import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { addBernsteinScalar } from "../../internal/bernstein-polynomials/addBernsteinScalar";
import { addBernsteinVector } from "../../internal/bernstein-polynomials/addBernsteinVector";
import { binomialCoefficient } from "../../internal/bernstein-polynomials/binomialCoefficient";
import { differentiateBernsteinScalar } from "../../internal/bernstein-polynomials/differentiateBernsteinScalar";
import { differentiateBernsteinVector } from "../../internal/bernstein-polynomials/differentiateBernsteinVector";
import { elevateBernsteinScalar } from "../../internal/bernstein-polynomials/elevateBernsteinScalar";
import { elevateBernsteinVector } from "../../internal/bernstein-polynomials/elevateBernsteinVector";
import { evaluateBernsteinScalar } from "../../internal/bernstein-polynomials/evaluateBernsteinScalar";
import { evaluateBernsteinVector } from "../../internal/bernstein-polynomials/evaluateBernsteinVector";
import { multiplyBernsteinScalar } from "../../internal/bernstein-polynomials/multiplyBernsteinScalar";
import { multiplyBernsteinVector } from "../../internal/bernstein-polynomials/multiplyBernsteinVector";
import { scaleBernsteinVector } from "../../internal/bernstein-polynomials/scaleBernsteinVector";

/**
 * Bernstein coefficient algebra in binary64 with explicit degree. Coefficient
 * arrays are nonempty and corresponding finite values unless a member states a
 * different case; callers own degree/index admission, parameter domains and
 * representable intermediate arithmetic. Construction does not certify a
 * regular curve or positive rational denominator.
 *
 * Degree elevation, multiplication, addition and differentiation preserve the
 * algebraic polynomial before floating-point rounding; no sampled fit or cubic
 * replacement is used. This internal algebra is shared by subdivision,
 * longitudinal grids and the public facade without circular
 * initialization.
 */
export namespace AutoMovieGeometryBernsteinAlgebra64 {
  /**
   * Return a binomial coefficient for integer indices 0<=k<=n; callers own
   * finite representability of the multiplicative factors.
   */
  export function choose(n: number, k: number): number {
    return binomialCoefficient(n, k);
  }
  /**
   * Evaluate nonempty scalar Bernstein coefficients, preserving supplied
   * coefficients at t=0 and t=1. An empty list is outside the nonempty
   * contract and yields `undefined`.
   */
  export function scalar(c: readonly number[], t: number): number {
    return evaluateBernsteinScalar(c, t);
  }
  /**
   * Evaluate nonempty vector Bernstein coefficients with copied exact
   * endpoints.
   */
  export function value(
    c: readonly AutoMovieVector3Tuple[],
    t: number,
  ): AutoMovieVector3Tuple {
    return evaluateBernsteinVector(c, t);
  }
  /**
   * Differentiate vector coefficients and apply the caller chart-scale factor.
   * A constant produces an empty vector coefficient array; evaluating that
   * array is outside value()'s nonempty-input contract.
   */
  export function tangent(
    c: readonly AutoMovieVector3Tuple[],
    scale: number = 1,
  ): AutoMovieBernsteinPolynomial64 {
    return differentiateBernsteinVector(c, scale);
  }
  /** Differentiate scalar coefficients; a constant returns the zero constant. */
  export function dScalar(c: readonly number[], scale: number = 1): number[] {
    return differentiateBernsteinScalar(c, scale);
  }
  /**
   * Raise scalar degree without changing its polynomial; a requested reduction
   * rejects.
   */
  export function elevateScalar(
    c: readonly number[],
    degree: number,
  ): number[] {
    return elevateBernsteinScalar(c, degree);
  }
  /** Raise each vector coordinate to one common Bernstein degree. */
  export function elevate(
    c: readonly AutoMovieVector3Tuple[],
    degree: number,
  ): AutoMovieBernsteinPolynomial64 {
    return elevateBernsteinVector(c, degree);
  }
  /** Multiply scalar Bernstein polynomials using binomial-weighted convolution. */
  export function product(
    a: readonly number[],
    b: readonly number[],
  ): number[] {
    return multiplyBernsteinScalar(a, b);
  }
  /** Multiply each vector coordinate by a scalar Bernstein polynomial. */
  export function productV(
    a: readonly number[],
    b: readonly AutoMovieVector3Tuple[],
  ): AutoMovieBernsteinPolynomial64 {
    return multiplyBernsteinVector(a, b);
  }
  /** Elevate to a common degree, then add the scaled vector polynomial. */
  export function add(
    a: readonly AutoMovieVector3Tuple[],
    b: readonly AutoMovieVector3Tuple[],
    factor: number = 1,
  ): AutoMovieBernsteinPolynomial64 {
    return addBernsteinVector(a, b, factor);
  }
  /** Elevate to a common degree, then add the scaled scalar polynomial. */
  export function addS(
    a: readonly number[],
    b: readonly number[],
    factor: number = 1,
  ): number[] {
    return addBernsteinScalar(a, b, factor);
  }
  /**
   * Multiply every vector coefficient by the same scalar without changing
   * degree.
   */
  export function scale(
    a: readonly AutoMovieVector3Tuple[],
    factor: number,
  ): AutoMovieBernsteinPolynomial64 {
    return scaleBernsteinVector(a, factor);
  }
}

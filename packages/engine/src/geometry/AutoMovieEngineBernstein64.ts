import { AutoMovieEngineBernsteinAlgebra64 as A } from "./AutoMovieEngineBernsteinAlgebra64";
import { AutoMovieEngineBernsteinGrid64 as G } from "./AutoMovieEngineBernsteinGrid64";
import { AutoMovieEngineBernsteinRational64 as L } from "./AutoMovieEngineBernsteinRational64";
import { AutoMovieEngineBernsteinSubdivision64 as S } from "./AutoMovieEngineBernsteinSubdivision64";
import type {
  AutoMovieBernsteinGrid64 as BernsteinGrid,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieRationalBernsteinScalar64,
  IAutoMovieRationalBernsteinVector64,
} from "@automovie/interface";

/**
 * Preserves the existing binary64 Bernstein namespace while responsibility
 * owners implement its operations. All five structural types and twenty-five
 * function names remain available, including the thirteen subdivision, grid and
 * quotient functions previously implemented directly in this namespace.
 * Function values are direct aliases; their coefficients, domains, errors and
 * arithmetic are unchanged. Internal owners depend on the algebra
 * implementation rather than this facade, preventing import cycles.
 */
export namespace AutoMovieEngineBernstein64 {
  /**
   * Binomial coefficient for admitted integer indices 0<=k<=n; preserves the
   * algebra owner's multiplicative order.
   */
  export function choose(n: number, k: number): number {
    return A.choose(n, k);
  }

  /**
   * Scalar Bernstein value at the supplied local parameter; no parameter
   * clamping or degree replacement.
   */
  export function scalar(c: readonly number[], t: number): number {
    return A.scalar(c, t);
  }

  /**
   * Vector Bernstein value at the supplied local parameter; returned
   * coordinates retain the coefficient units.
   */
  export function value(
    c: readonly AutoMovieVector3Tuple[],
    t: number,
  ): AutoMovieVector3Tuple {
    return A.value(c, t);
  }

  /**
   * Vector derivative coefficients with the caller's chart scale; a constant
   * retains the original empty-net result.
   */
  export function tangent(
    c: readonly AutoMovieVector3Tuple[],
    scale: number = 1,
  ): AutoMovieBernsteinPolynomial64 {
    return A.tangent(c, scale);
  }

  /**
   * Scalar derivative coefficients with the caller's chart scale; a constant
   * yields the original zero constant.
   */
  export function dScalar(c: readonly number[], scale: number = 1): number[] {
    return A.dScalar(c, scale);
  }

  /**
   * Raises scalar degree without changing the polynomial; a requested degree
   * reduction rejects.
   */
  export function elevateScalar(
    c: readonly number[],
    degree: number,
  ): number[] {
    return A.elevateScalar(c, degree);
  }

  /**
   * Raises all three vector coordinates to one Bernstein degree without
   * fitting.
   */
  export function elevate(
    c: readonly AutoMovieVector3Tuple[],
    degree: number,
  ): AutoMovieBernsteinPolynomial64 {
    return A.elevate(c, degree);
  }

  /**
   * Scalar Bernstein product using the original binomial-weighted coefficient
   * convolution.
   */
  export function product(
    a: readonly number[],
    b: readonly number[],
  ): number[] {
    return A.product(a, b);
  }

  /**
   * Scalar-by-vector Bernstein product, retaining every coordinate and the
   * resulting degree.
   */
  export function productV(
    a: readonly number[],
    b: readonly AutoMovieVector3Tuple[],
  ): AutoMovieBernsteinPolynomial64 {
    return A.productV(a, b);
  }

  /**
   * Vector polynomial sum after exact algebraic degree elevation, with the
   * original optional factor.
   */
  export function add(
    a: readonly AutoMovieVector3Tuple[],
    b: readonly AutoMovieVector3Tuple[],
    factor: number = 1,
  ): AutoMovieBernsteinPolynomial64 {
    return A.add(a, b, factor);
  }

  /**
   * Scalar polynomial sum after degree elevation, with the original optional
   * factor.
   */
  export function addS(
    a: readonly number[],
    b: readonly number[],
    factor: number = 1,
  ): number[] {
    return A.addS(a, b, factor);
  }

  /**
   * Multiplies each vector coefficient by one scalar without changing degree.
   */
  export function scale(
    a: readonly AutoMovieVector3Tuple[],
    factor: number,
  ): AutoMovieBernsteinPolynomial64 {
    return A.scale(a, factor);
  }

  /**
   * Two De Casteljau restrictions at the supplied local parameter, retaining
   * both child coefficient nets.
   */
  export function split(
    c: readonly AutoMovieVector3Tuple[],
    t: number,
  ): [AutoMovieBernsteinPolynomial64, AutoMovieBernsteinPolynomial64] {
    return S.split(c, t);
  }

  /**
   * Scalar restrictions from the same vector De Casteljau arithmetic path.
   */
  export function splitS(
    c: readonly number[],
    t: number,
  ): [number[], number[]] {
    return S.splitS(c, t);
  }

  /**
   * Vector polynomial restricted to ordered local endpoints inside [0,1];
   * invalid endpoints reject.
   */
  export function restrict(
    c: readonly AutoMovieVector3Tuple[],
    a: number,
    b: number,
  ): AutoMovieBernsteinPolynomial64 {
    return S.restrict(c, a, b);
  }

  /**
   * Scalar polynomial restricted to the same ordered local interval as the
   * vector operation.
   */
  export function restrictS(
    c: readonly number[],
    a: number,
    b: number,
  ): number[] {
    return S.restrictS(c, a, b);
  }

  /**
   * Three vector restrictions covering equal parameter thirds; they need not
   * have equal physical arc length.
   */
  export function thirds(
    c: readonly AutoMovieVector3Tuple[],
  ): AutoMovieBernsteinPolynomial64[] {
    return S.thirds(c);
  }

  /**
   * Three scalar restrictions covering the same equal parameter thirds.
   */
  export function thirdsS(c: readonly number[]): number[][] {
    return S.thirdsS(c);
  }

  /**
   * Four longitudinal Bernstein rows from endpoint paths and complete
   * physical-chart derivatives.
   */
  export function hermite(
    a: readonly AutoMovieVector3Tuple[],
    b: readonly AutoMovieVector3Tuple[],
    da: readonly AutoMovieVector3Tuple[],
    db: readonly AutoMovieVector3Tuple[],
    length: number,
  ): BernsteinGrid {
    return G.hermite(a, b, da, db, length);
  }

  /**
   * Evaluates the outer grid parameter while retaining the complete inner
   * polynomial coefficients.
   */
  export function gridValue(
    g: BernsteinGrid,
    t: number,
  ): AutoMovieBernsteinPolynomial64 {
    return G.gridValue(g, t);
  }

  /**
   * Outer-parameter derivative grid with the caller's chart scale.
   */
  export function gridTangent(
    g: BernsteinGrid,
    scale: number = 1,
  ): BernsteinGrid {
    return G.gridTangent(g, scale);
  }

  /**
   * Legacy aligned thirds of homogeneous vector numerator and scalar
   * denominator.
   */
  export function thirdsR(
    r: IAutoMovieRationalBernsteinVector64,
  ): IAutoMovieRationalBernsteinVector64[] {
    return L.thirdsR(r);
  }

  /**
   * Legacy vector quotient value or derivative; a nonpositive evaluated
   * denominator rejects.
   */
  export function evaluateR(
    r: IAutoMovieRationalBernsteinVector64,
    t: number,
    derivative: boolean = false,
  ): AutoMovieVector3Tuple {
    return L.evaluateR(r, t, derivative);
  }

  /**
   * Legacy scalar quotient value or derivative; a nonpositive evaluated
   * denominator rejects.
   */
  export function evaluateS(
    r: IAutoMovieRationalBernsteinScalar64,
    t: number,
    derivative: boolean = false,
  ): number {
    return L.evaluateS(r, t, derivative);
  }

  /**
   * Legacy control-positive rational scalar transition preserving its endpoint
   * values and slopes.
   */
  export function positiveScalar(
    a: number,
    b: number,
    da: number,
    db: number,
  ): IAutoMovieRationalBernsteinScalar64 {
    return L.positiveScalar(a, b, da, db);
  }
}

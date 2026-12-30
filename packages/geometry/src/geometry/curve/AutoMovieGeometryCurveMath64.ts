import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import * as implementation from "../../internal/curve/engineCurveMath64";

/**
 * Binary64 vector and cubic Bernstein operations for three-component
 * coefficient fields. PCHIP supplies shape-preserving scalar station
 * derivatives; subdivision retains the requested arithmetic path rather than
 * promising symbolic exactness.
 */
export namespace AutoMovieGeometryCurveMath64 {
  /**
   * Copy the first three components into a fresh vector; the caller supplies a
   * valid three-component value.
   */
  export function clone(a: readonly number[]): AutoMovieVector3Tuple {
    return implementation.clone(a);
  }

  /**
   * Add two vectors in the same chart and units; no placement or derivative
   * conversion is performed.
   */
  export function add(
    a: readonly number[],
    b: readonly number[],
  ): AutoMovieVector3Tuple {
    return implementation.add(a, b);
  }

  /**
   * Subtract two vectors in the same chart and units; no placement or
   * derivative conversion is performed.
   */
  export function sub(
    a: readonly number[],
    b: readonly number[],
  ): AutoMovieVector3Tuple {
    return implementation.sub(a, b);
  }

  /**
   * Multiply every component by the supplied scalar; callers own the scalar's
   * physical or parameter meaning.
   */
  export function scale(
    a: readonly number[],
    n: number,
  ): AutoMovieVector3Tuple {
    return implementation.scale(a, n);
  }

  /**
   * Affine interpolation a + (b - a)t in binary64; t is dimensionless and
   * extrapolation is not clamped.
   */
  export function mix(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    t: number,
  ): AutoMovieVector3Tuple {
    return implementation.mix(a, b, t);
  }

  /**
   * Convert endpoint values and derivatives to cubic Bernstein coefficients
   * using the supplied positive physical or phase interval dy. Derivatives are
   * with respect to that interval's chart, not the unit cubic parameter.
   */
  export function hermite(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    da: AutoMovieVector3Tuple,
    db: AutoMovieVector3Tuple,
    dy: number,
  ): IAutoMovieCurveMath64.Span {
    return implementation.hermite(a, b, da, db, dy);
  }

  /**
   * Convert exactly four cubic Bernstein controls to endpoint Hermite data on a
   * positive finite chart width. Derivatives are dP/ds, not unit directions or
   * unit-parameter derivatives. Endpoints and derivatives own fresh triples.
   * The inverse is algebraic in real arithmetic; finite evaluation does not
   * promise bitwise round trips or recover handles already lost to rounding. A
   * noncubic net and unresolved binary64 derivatives throw. Only the incident pair
   * contributes at each end. If scale or subtraction overflows or a nonzero
   * rate rounds to zero, the quotient is evaluated on a common dyadic grid.
   */
  export function toHermite(
    span: readonly (readonly number[])[],
    dy: number,
  ): IAutoMovieCurveMath64.IToHermiteResult {
    return implementation.toHermite(span, dy);
  }

  /**
   * Evaluate the four-coefficient cubic Bernstein formula at dimensionless t;
   * the caller owns range checks and the coefficient units.
   */
  export function cubic(
    a: readonly AutoMovieVector3Tuple[],
    t: number,
  ): AutoMovieVector3Tuple {
    return implementation.cubic(a, t);
  }

  /**
   * Evaluate the cubic derivative divided by dy, yielding derivative per
   * physical or phase unit rather than per unit t; callers must supply nonzero
   * chart width. Signed widths and extrapolated t retain the same basis
   * arithmetic. This evaluator adds no admission or finite-result exception;
   * inverse conversion separately admits its stricter endpoint record.
   */
  export function derivative(
    a: readonly AutoMovieVector3Tuple[],
    t: number,
    dy: number,
  ): AutoMovieVector3Tuple {
    return implementation.derivative(a, t, dy);
  }

  /**
   * De Casteljau subdivision at dimensionless t. The affine flag preserves the
   * caller's chosen blend operation order; both children retain the same value
   * units.
   */
  export function split(
    a: readonly AutoMovieVector3Tuple[],
    t: number,
    affine: boolean = false,
  ): [IAutoMovieCurveMath64.Span, IAutoMovieCurveMath64.Span] {
    return implementation.split(a, t, affine);
  }

  /**
   * Subdivide one cubic by positive relative widths while retaining coefficient
   * units; nonpositive widths reject. The widths determine fractions and need
   * not sum to one. A cut that rounds to one uses the reverse chart. A
   * fraction too small to represent even on its nearer side rejects.
   */
  export function partition(
    a: readonly AutoMovieVector3Tuple[],
    widths: readonly number[],
    affine: boolean = false,
  ): IAutoMovieCurveMath64.Span[] {
    return implementation.partition(a, widths, affine);
  }

  /**
   * Delegates to the engine slope owner AutoMovieGeometryPchip64.slopes with the
   * same station ordering and derivative units; that selected public operation
   * documents admission, arithmetic, cost and ownership.
   */
  /**
   * The shape-preserving piecewise cubic Hermite (PCHIP) slopes dy/dx at
   * strictly increasing stations (Fritsch and Carlson 1980). Two points use
   * their common secant; zero or opposite-sign adjacent secants give a zero
   * interior slope.
   *
   * @param xs The stations, strictly increasing.
   * @param values The value at each station.
   * @returns The slope at each station.
   */
  export function slopes(
    xs: readonly number[],
    values: readonly number[],
  ): number[] {
    return implementation.slopes(xs, values);
  }

  /**
   * Delegates to the engine slope owner AutoMovieGeometryPchip64.fieldSlopes with
   * the same station ordering and derivative units; that selected public
   * operation documents admission, arithmetic, cost and ownership.
   */
  /**
   * The PCHIP slopes of each component of three-component nodes along the
   * stations, row by row.
   *
   * @param xs The stations, strictly increasing.
   * @param rows Each row's three-component nodes, one per station.
   * @returns Each row's slopes, one triple per station.
   */
  export function fieldSlopes(
    xs: readonly number[],
    rows: readonly (readonly (readonly number[])[])[],
  ): [number, number, number][][] {
    return implementation.fieldSlopes(xs, rows);
  }

  /**
   * Periodic scalar PCHIP over the supplied angular widths, using one wrapped
   * neighbor on each end. Returns one-third angular derivatives so multiplying
   * by a span width produces a cubic handle offset.
   */
  export function angular(
    points: readonly AutoMovieVector3Tuple[],
    widths: readonly number[],
  ): AutoMovieVector3Tuple[] {
    return implementation.angular(points, widths);
  }

  /**
   * Build a periodic cubic path from supports and one-third angular
   * derivatives. Each outgoing and next incoming handle uses that span's width;
   * array layouts must correspond.
   */
  export function spans(
    points: readonly AutoMovieVector3Tuple[],
    handles: readonly AutoMovieVector3Tuple[],
    widths: readonly number[],
  ): IAutoMovieCurveMath64.Span[] {
    return implementation.spans(points, handles, widths);
  }
}

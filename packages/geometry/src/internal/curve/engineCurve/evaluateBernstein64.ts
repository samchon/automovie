import {
  type AutoMovieVector3Tuple,
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import type { IBernsteinSample } from "./IBernsteinSample";

// Reused synchronous scratch arrays (no callbacks; overwritten on every call).
let SCRATCH_CAP: number = 16;
let SCRATCH_X: Float64Array = new Float64Array(SCRATCH_CAP);
let SCRATCH_Y: Float64Array = new Float64Array(SCRATCH_CAP);
let SCRATCH_Z: Float64Array = new Float64Array(SCRATCH_CAP);
let SCRATCH_WORK: Float64Array = new Float64Array(SCRATCH_CAP);
let SCRATCH_NORM: Float64Array = new Float64Array(SCRATCH_CAP);

function ensureScratch(length: number): void {
  if (length <= SCRATCH_CAP) return;
  while (SCRATCH_CAP < length) SCRATCH_CAP *= 2;
  SCRATCH_X = new Float64Array(SCRATCH_CAP);
  SCRATCH_Y = new Float64Array(SCRATCH_CAP);
  SCRATCH_Z = new Float64Array(SCRATCH_CAP);
  SCRATCH_WORK = new Float64Array(SCRATCH_CAP);
  SCRATCH_NORM = new Float64Array(SCRATCH_CAP);
}

/**
 * Evaluate a Bernstein piece and its local derivative at `t` in `[0, 1]`.
 *
 * Position is in millimetres, the derivative per unit `t`. A hybrid piece uses
 * its own polynomial degree along its axis. Throws for invalid coefficients or domain, an
 * inconsistent cache or unrepresentable results.
 */
export function evaluateBernstein64(
  piece: IAutoMovieBernsteinCurvePiece64,
  t: number,
): IAutoMovieEvaluateBernstein64.IResult {
  if (
    !(t >= 0 && t <= 1) ||
    !(piece.degree >= 0) ||
    !Number.isInteger(piece.degree)
  )
    throw new Error("Invalid Bernstein degree or local parameter");
  const controls: readonly Readonly<AutoMovieVector3Tuple>[] =
    piece.primitive === "polynomialBezier"
      ? piece.controls
      : piece.homogeneousNumerator;
  const count: number = piece.degree + 1;
  if (controls.length !== count)
    throw new Error("Declared degree disagrees with complete coefficients");
  if (
    piece.parameterDomain !== undefined &&
    (piece.parameterDomain[0] !== 0 || piece.parameterDomain[1] !== 1)
  )
    throw new Error("Only normalized local domain [0,1] is supported");
  if (piece.qInterval !== undefined && piece.qInterval[1] <= piece.qInterval[0])
    throw new Error("Invalid physical path interval");

  ensureScratch(count);
  for (let i: number = 0; i < count; ++i) {
    const c: Readonly<AutoMovieVector3Tuple> = controls[i]!;
    SCRATCH_X[i] = c[0];
    SCRATCH_Y[i] = c[1];
    SCRATCH_Z[i] = c[2];
  }

  if (piece.primitive !== "polynomialBezier") {
    const weights: readonly number[] = piece.weights;
    if (weights.length !== count)
      throw new Error("Complete positive Bernstein denominator required");
    for (let i: number = 0; i < count; ++i)
      if (!(weights[i]! > 0))
        throw new Error("Complete positive Bernstein denominator required");
    if (piece.controls !== undefined) {
      const cache: readonly Readonly<AutoMovieVector3Tuple>[] = piece.controls;
      if (cache.length !== count)
        throw new Error("Derived rational control cache count mismatch");
      for (let i: number = 0; i < count; i++) {
        const w: number = weights[i]!;
        const aliasPt: Readonly<AutoMovieVector3Tuple> = cache[i]!;
        for (let k: number = 0; k < 3; k++) {
          const numerator: number =
            k === 0 ? SCRATCH_X[i]! : k === 1 ? SCRATCH_Y[i]! : SCRATCH_Z[i]!;
          const actual: number = numerator / w;
          const alias: number = aliasPt[k]!;
          // An overflowed or underflowed quotient cannot confirm the cache.
          if (
            Math.abs(actual) === Infinity ||
            (numerator !== 0 && actual === 0)
          )
            throw new Error("Unresolved rational cache quotient");
          if (
            Math.abs(actual - alias) >
            32 *
              Number.EPSILON *
              Math.max(Math.abs(actual), Math.abs(alias), Number.MIN_VALUE)
          )
            throw new Error(
              "Derived cache contradicts actual numerator and denominator",
            );
        }
      }
    }
  }
  if (piece.primitive === "rationalPlanePolynomialAxisBezier") {
    if (piece.axisControls.length === 0)
      throw new Error("Complete scalar coefficients required");
    if (
      Math.abs(hypotBinary64(piece.axis[0], piece.axis[1], piece.axis[2]) - 1) >
      64 * Number.EPSILON
    )
      throw new Error("A unit axis required");
  }

  /**
   * Single-pass de Casteljau computing both value and derivative from the
   * penultimate level `(w0, w1)`: `B(t) = w0 + t (w1 - w0)` and
   * `B'(t) = degree * (w1 - w0)`. Returns `undefined` if any step overflows.
   */
  function singlePass(
    coefficients: ArrayLike<number>,
    len: number,
  ): IBernsteinSample | undefined {
    if (len === 1) return { point: coefficients[0]!, derivative: 0 };
    const degree: number = len - 1;
    if (t === 0) {
      const a0: number = coefficients[0]!;
      const diff: number = coefficients[1]! - a0;
      const deriv: number = degree * diff;
      if (
        AutoMovieGeometryMath.overflowsBinary64(diff) ||
        AutoMovieGeometryMath.overflowsBinary64(deriv)
      )
        return undefined;
      return { point: a0, derivative: deriv };
    }
    if (t === 1) {
      const aLast: number = coefficients[degree]!;
      const diff: number = aLast - coefficients[degree - 1]!;
      const deriv: number = degree * diff;
      if (
        AutoMovieGeometryMath.overflowsBinary64(diff) ||
        AutoMovieGeometryMath.overflowsBinary64(deriv)
      )
        return undefined;
      return { point: aLast, derivative: deriv };
    }
    for (let i: number = 0; i < len; ++i) SCRATCH_WORK[i] = coefficients[i]!;
    for (let n: number = degree; n > 1; --n) {
      for (let i: number = 0; i < n; ++i) {
        const next: number =
          SCRATCH_WORK[i]! + t * (SCRATCH_WORK[i + 1]! - SCRATCH_WORK[i]!);
        // Detects overflow of this code's own step, not an invalid input.
        if (AutoMovieGeometryMath.overflowsBinary64(next)) return undefined;
        SCRATCH_WORK[i] = next;
      }
    }
    const w0: number = SCRATCH_WORK[0]!;
    const w1: number = SCRATCH_WORK[1]!;
    const diff: number = w1 - w0;
    const point: number = w0 + t * diff;
    const derivative: number = degree * diff;
    if (
      AutoMovieGeometryMath.overflowsBinary64(diff) ||
      AutoMovieGeometryMath.overflowsBinary64(point) ||
      AutoMovieGeometryMath.overflowsBinary64(derivative)
    )
      return undefined;
    return { point, derivative };
  }

  function sample(
    coefficients: ArrayLike<number>,
    len: number,
  ): IBernsteinSample {
    ensureScratch(len);
    const direct: IBernsteinSample | undefined = singlePass(coefficients, len);
    if (direct !== undefined) return direct;
    // Both evaluation and differentiation are homogeneous in the
    // coefficients. Retry only arithmetic outside the ordinary range.
    let scale: number = 0;
    for (let i: number = 0; i < len; ++i) {
      const a: number = Math.abs(coefficients[i]!);
      if (a > scale) scale = a;
    }
    if (scale === 0) return { point: 0, derivative: 0 };
    for (let i: number = 0; i < len; ++i)
      SCRATCH_NORM[i] = coefficients[i]! / scale;
    const scaled: IBernsteinSample = singlePass(SCRATCH_NORM, len) ?? {
      point: Infinity,
      derivative: Infinity,
    };
    return {
      point: scale * scaled.point,
      derivative: scale * scaled.derivative,
    };
  }

  function product(a: number, b: number): number {
    const result: number = a * b;
    if (a !== 0 && b !== 0 && result === 0)
      throw new Error("Unresolved product underflow");
    return result;
  }
  function quotient(a: number, b: number): number {
    const result: number = a / b;
    if (a !== 0 && result === 0)
      throw new Error("Unresolved quotient underflow");
    return result;
  }

  const sx: IBernsteinSample = sample(SCRATCH_X, count);
  const sy: IBernsteinSample = sample(SCRATCH_Y, count);
  const sz: IBernsteinSample = sample(SCRATCH_Z, count);
  const p: AutoMovieVector3Tuple = [sx.point, sy.point, sz.point];
  const d: AutoMovieVector3Tuple = [
    sx.derivative,
    sy.derivative,
    sz.derivative,
  ];

  if (piece.primitive !== "polynomialBezier") {
    const denominator: IBernsteinSample = sample(piece.weights, count);
    const q: number = denominator.point;
    const dq: number = denominator.derivative;
    // The upper bound detects overflow of this code's own denominator, not an
    // invalid input.
    if (q === Infinity || q <= 0)
      throw new Error("Unresolved positive denominator");
    const square: number = product(q, q);
    for (const k of [0, 1, 2] as const) {
      const point: number = quotient(p[k], q);
      // Overflow of this code's own products selects the divided form; these
      // tests never judge an input and run before opposite infinities meet.
      let numerator: number = Infinity;
      if (!AutoMovieGeometryMath.overflowsBinary64(square)) {
        const forward: number = product(d[k], q);
        const backward: number = product(p[k], dq);
        if (
          !AutoMovieGeometryMath.overflowsBinary64(forward) &&
          !AutoMovieGeometryMath.overflowsBinary64(backward)
        )
          numerator = forward - backward;
      }
      // Divide by the positive denominator before combining terms when
      // homogeneous products exceed their binary64 range.
      d[k] = AutoMovieGeometryMath.overflowsBinary64(numerator)
        ? quotient(d[k], q) - product(point, quotient(dq, q))
        : quotient(numerator, square);
      p[k] = point;
    }
  }
  if (piece.primitive === "rationalPlanePolynomialAxisBezier") {
    const { axis }: { axis: Readonly<AutoMovieVector3Tuple> } = piece;
    const along: IBernsteinSample = sample(
      piece.axisControls,
      piece.axisControls.length,
    );
    // Replace the component along the axis and leave the others as they are.
    const point: number =
      along.point - (p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2]);
    const derivative: number =
      along.derivative - (d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]);
    p[0] += point * axis[0];
    p[1] += point * axis[1];
    p[2] += point * axis[2];
    d[0] += derivative * axis[0];
    d[1] += derivative * axis[1];
    d[2] += derivative * axis[2];
  }
  // Detects overflow of this code's own evaluation, not an invalid input.
  if (
    AutoMovieGeometryMath.overflowsBinary64(p[0]) ||
    AutoMovieGeometryMath.overflowsBinary64(p[1]) ||
    AutoMovieGeometryMath.overflowsBinary64(p[2]) ||
    AutoMovieGeometryMath.overflowsBinary64(d[0]) ||
    AutoMovieGeometryMath.overflowsBinary64(d[1]) ||
    AutoMovieGeometryMath.overflowsBinary64(d[2])
  )
    throw new Error("Bernstein point and derivative must remain finite");
  return { point: p, derivative: d };
}

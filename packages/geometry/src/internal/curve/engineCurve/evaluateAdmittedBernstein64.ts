import {
  type AutoMovieVector3Tuple,
  type IAutoMovieBernsteinCurvePiece64,
  type IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import type { IBernsteinSample } from "./IBernsteinSample";

/**
 * Evaluate an admitted Bernstein piece and its local derivative at `t`.
 *
 * The caller has admitted the coefficients, weights, cache, axis and domain,
 * and `t` lies in `[0, 1]`. Throws only for unrepresentable results.
 */
export function evaluateAdmittedBernstein64(
  piece: IAutoMovieBernsteinCurvePiece64,
  t: number,
): IAutoMovieEvaluateBernstein64.IResult {
  const controls: readonly Readonly<AutoMovieVector3Tuple>[] =
    piece.primitive === "polynomialBezier"
      ? piece.controls
      : piece.homogeneousNumerator;
  const count: number = piece.degree + 1;
  const x = new Float64Array(count);
  const y = new Float64Array(count);
  const z = new Float64Array(count);
  let work: Float64Array | undefined;
  let norm: Float64Array | undefined;
  for (let i: number = 0; i < count; ++i) {
    const c: Readonly<AutoMovieVector3Tuple> = controls[i]!;
    x[i] = c[0];
    y[i] = c[1];
    z[i] = c[2];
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
    if (!work || work.length < len) work = new Float64Array(len);
    for (let i: number = 0; i < len; ++i) work[i] = coefficients[i]!;
    for (let n: number = degree; n > 1; --n) {
      for (let i: number = 0; i < n; ++i) {
        const next: number = work[i]! + t * (work[i + 1]! - work[i]!);
        // Detects overflow of this code's own step, not an invalid input.
        if (AutoMovieGeometryMath.overflowsBinary64(next)) return undefined;
        work[i] = next;
      }
    }
    const w0: number = work[0]!;
    const w1: number = work[1]!;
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
    if (!norm || norm.length < len) norm = new Float64Array(len);
    for (let i: number = 0; i < len; ++i) norm[i] = coefficients[i]! / scale;
    const scaled: IBernsteinSample = singlePass(norm, len) ?? {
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

  const sx: IBernsteinSample = sample(x, count);
  const sy: IBernsteinSample = sample(y, count);
  const sz: IBernsteinSample = sample(z, count);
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

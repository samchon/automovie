import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { isOneSecond } from "../curve-writing/isOneSecond";
import { curveKnots } from "./curveKnots";

/**
 * Add two curves of one kind on their common knots in one linear pass.
 *
 * Same-instant knots within {@link isOneSecond} unify without creating sliver pieces,
 * with `first` taking precedence over `second`. Preserve a shared stop when rounding
 * the summed coefficients would give the end a speed of its own.
 */
export function addCurves(
  first: IAutoMovieStagedCurve,
  second: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  const k1: ArrayLike<number> = first.repeats === undefined ? first.times : curveKnots(first);
  const k2: ArrayLike<number> = second.repeats === undefined ? second.times : curveKnots(second);
  const merged: number[] = [];
  let i1: number = 0;
  let i2: number = 0;
  const n1: number = k1.length;
  const n2: number = k2.length;
  const push = (t: number): void => {
    const last: number | undefined = merged.length > 0 ? merged[merged.length - 1] : undefined;
    if (last !== undefined && isOneSecond(last, t)) return;
    merged.push(t);
  };
  while (i1 < n1 && i2 < n2) {
    const t1: number = k1[i1]!;
    const t2: number = k2[i2]!;
    if (isOneSecond(t1, t2)) {
      push(t1);
      ++i1;
      ++i2;
    } else if (t1 < t2) {
      push(t1);
      ++i1;
    } else {
      push(t2);
      ++i2;
    }
  }
  while (i1 < n1) push(k1[i1++]!);
  while (i2 < n2) push(k2[i2++]!);

  const times: Float64Array = Float64Array.from(merged);
  const { width } = first;
  const pieces: number = times.length - 1;
  const stride: number = 4 * width;
  const coefficients: Float64Array = new Float64Array(stride * pieces);
  const bufA: Float64Array = new Float64Array(stride);
  const bufB: Float64Array = new Float64Array(stride);
  const ends = pieces > 1 ? new Float64Array(2 * width) : undefined;
  const cursorA = createCursor(first);
  const cursorB = createCursor(second);

  for (let piece: number = 0; piece < pieces; ++piece) {
    const a: number = times[piece]!;
    const b: number = times[piece + 1]!;
    const duration: number = b - a;
    const dstBase: number = stride * piece;
    cursorA.read(a, b, bufA);
    cursorB.read(a, b, bufB);
    for (let k: number = 0; k < stride; ++k)
      coefficients[dstBase + k] = bufA[k]! + bufB[k]!;
    for (let axis: number = 0; axis < width; ++axis) {
      const localAt: number = 4 * axis;
      const at: number = dstBase + localAt;
      if (ends) {
        // Adding the coefficients and then evaluating can round one bit away
        // from adding the two values. Keep a continuous moving seam continuous
        // only when each input agrees exactly across it. A step, even of one
        // bit, keeps its stated right side. Stops also keep their exact value.
        if (piece && ends[axis] === bufA[localAt] && ends[width + axis] === bufB[localAt] &&
          coefficients[at + 1] !== 0) {
          const prior = Cubic.cubicValue(coefficients, at - stride, a - times[piece - 1]!);
          const value = coefficients[at]!;
          if (prior !== value && AutoMovieGeometryMath.adjacentFloat64(value, prior > value) === prior)
            coefficients[at] = prior;
        }
        if (piece + 1 < pieces) {
          ends[axis] = Cubic.cubicValue(bufA, localAt, duration);
          ends[width + axis] = Cubic.cubicValue(bufB, localAt, duration);
        }
      }
      if (
        Cubic.cubicRate(bufA, localAt, duration) !== 0 ||
        Cubic.cubicRate(bufB, localAt, duration) !== 0
      ) continue;
      const residual: number = Cubic.cubicRate(coefficients, at, duration);
      if (residual === 0) continue;
      // The quadratic term contributes twice its coefficient times the duration
      // to the final rate. Adjusting it leaves the starting value and rate intact.
      const original: number = coefficients[at + 2]!;
      coefficients[at + 2] = original - residual / (2 * duration);
      if (Cubic.cubicRate(coefficients, at, duration) !== 0)
        coefficients[at + 2] = original;
    }
  }
  if (!first.terminal && !second.terminal)
    return { kind: first.kind, width, times, coefficients };
  const terminal = new Float64Array(width);
  const other = new Float64Array(width);
  Cubic.readStagedCurve(first, times[pieces]!, "right", terminal);
  Cubic.readStagedCurve(second, times[pieces]!, "right", other);
  for (let c = 0; c < width; ++c) terminal[c] = terminal[c]! + other[c]!;
  return { kind: first.kind, width, times, coefficients, terminal };
}

function createCursor(curve: IAutoMovieStagedCurve): {
  read: (a: number, b: number, out: Float64Array) => void;
} {
  const { times, coefficients, width, repeats } = curve;
  const srcPieces: number = times.length - 1;
  const passes: number = repeats?.count ?? 1;
  const rise: Float64Array | undefined = repeats?.rise;
  const curveStart: number = times[0]!;
  const period: number = times[srcPieces]! - curveStart;
  const curveEnd: number = curveStart + passes * period;
  let pass: number = 0;
  let piece: number = 0;
  let positioned: boolean = false;
  let endValues: Float64Array | null = null;
  const getEndValues = (): Float64Array => {
    if (endValues !== null) return endValues;
    endValues = new Float64Array(width);
    const lastSpan: number = times[srcPieces]! - times[srcPieces - 1]!;
    for (let c: number = 0; c < width; ++c) {
      endValues[c] =
        (curve.terminal?.[c] ?? Cubic.cubicValue(coefficients, 4 * (width * (srcPieces - 1) + c), lastSpan)) +
        (passes - 1) * (rise?.[c] ?? 0);
    }
    return endValues;
  };
  return {
    read(a: number, b: number, out: Float64Array): void {
      if (b <= curveStart || (a < curveStart && !isOneSecond(a, curveStart))) {
        out.fill(0);
        for (let c: number = 0; c < width; ++c) out[4 * c] = coefficients[4 * c]!;
        return;
      }
      if (a >= curveEnd || isOneSecond(a, curveEnd)) {
        out.fill(0);
        const ends: Float64Array = getEndValues();
        for (let c: number = 0; c < width; ++c) out[4 * c] = ends[c]!;
        return;
      }
      if (!positioned) {
        positioned = true;
        if (passes > 1 && period > 0 && a > curveStart)
          pass = Math.min(passes - 1, Math.floor((a - curveStart) / period));
      }
      const mid: number = a + (b - a) / 2;
      let knotStart: number = pass === 0 ? times[piece]! : Cubic.curveKnotSecond(times, piece, pass);
      let knotEnd: number = pass === 0 ? times[piece + 1]! : Cubic.curveKnotSecond(times, piece + 1, pass);
      while (pass < passes - 1 || piece < srcPieces - 1) {
        if (knotEnd > mid && !isOneSecond(knotEnd, a)) break;
        ++piece;
        if (piece === srcPieces) {
          piece = 0;
          ++pass;
        }
        knotStart = knotEnd;
        knotEnd = pass === 0 ? times[piece + 1]! : Cubic.curveKnotSecond(times, piece + 1, pass);
      }
      const elapsed: number = isOneSecond(a, knotStart) ? 0 : Math.max(0, a - knotStart);
      if (elapsed === 0 && pass === 0) {
        const srcBase: number = 4 * width * piece;
        out.set(coefficients.subarray(srcBase, srcBase + 4 * width), 0);
      } else {
        for (let c: number = 0; c < width; ++c) {
          Cubic.restartCubicPiece(
            out,
            4 * c,
            coefficients,
            4 * (width * piece + c),
            elapsed,
          );
          if (pass > 0 && rise !== undefined) out[4 * c]! += pass * rise[c]!;
        }
      }
    },
  };
}

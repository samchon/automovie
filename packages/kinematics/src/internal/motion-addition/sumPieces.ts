import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { atJoinedKnot } from "./atJoinedKnot";
import { constantPieces } from "./constantPieces";
import { joinKnots } from "./joinKnots";
import { scalarPieces } from "./scalarPieces";
import { unrollPieces } from "./unrollPieces";

/**
 * Add curves of one number up. Outside its own seconds a curve adds nothing.
 *
 * Between two knots of the union every curve is one cubic, so the sum is exact. The numbers of
 * each power are added in rising order, so the order of the curves changes no bit.
 *
 * Repeated curves that share an exact period and pass count with only constant offsets covering
 * the same full span keep their `repeats` representation without unrolling; any other mix
 * unrolls repeated curves first so no later cycle is ever dropped.
 *
 * @param stated Seconds that keep every bit when another knot lies on them.
 */
export function sumPieces(
  curves: readonly IAutoMovieStagedCurve[],
  stated: Iterable<number>,
): IAutoMovieStagedCurve {
  let hasRepeats: boolean = false;
  for (let i: number = 0; i < curves.length; ++i) {
    if (curves[i]!.repeats !== undefined) {
      hasRepeats = true;
      break;
    }
  }
  if (!hasRepeats) return sumPlain(curves, stated);

  const repeated: IAutoMovieStagedCurve[] = [];
  const constants: IAutoMovieStagedCurve[] = [];
  let canKeepRepeats: boolean = true;
  for (let i: number = 0; i < curves.length; ++i) {
    const curve: IAutoMovieStagedCurve = curves[i]!;
    if (curve.repeats !== undefined) {
      repeated.push(curve);
    } else if (isConstantCurve(curve)) {
      constants.push(curve);
    } else {
      canKeepRepeats = false;
      break;
    }
  }

  if (canKeepRepeats && repeated.length > 0) {
    const ref: IAutoMovieStagedCurve = repeated[0]!;
    const refStart: number = ref.times[0]!;
    const refPeriodEnd: number = ref.times[ref.times.length - 1]!;
    const refCount: number = ref.repeats!.count;
    const refFullEnd: number = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(
      ref.times,
      ref.times.length - 1,
      refCount - 1,
    );
    let compatible: boolean = true;
    for (let i: number = 1; i < repeated.length; ++i) {
      const other: IAutoMovieStagedCurve = repeated[i]!;
      if (
        other.times[0] !== refStart ||
        other.times[other.times.length - 1] !== refPeriodEnd ||
        other.repeats!.count !== refCount
      ) {
        compatible = false;
        break;
      }
    }
    if (compatible) {
      for (let i: number = 0; i < constants.length; ++i) {
        const c: IAutoMovieStagedCurve = constants[i]!;
        if (c.times[0] !== refStart || c.times[1] !== refFullEnd) {
          compatible = false;
          break;
        }
      }
    }
    if (compatible) {
      const nonZeroConstants: IAutoMovieStagedCurve[] = [];
      for (let i: number = 0; i < constants.length; ++i) {
        const value: number = constants[i]!.coefficients[0]!;
        if (value !== 0)
          nonZeroConstants.push(constantPieces(value, refStart, refPeriodEnd));
      }
      if (repeated.length === 1 && nonZeroConstants.length === 0)
        return normalizeZeroCurve(ref);
      const periodCurves: IAutoMovieStagedCurve[] = [];
      for (let i: number = 0; i < repeated.length; ++i) {
        const r: IAutoMovieStagedCurve = repeated[i]!;
        periodCurves.push({
          kind: r.kind,
          width: r.width,
          times: r.times,
          coefficients: r.coefficients,
        });
      }
      for (let i: number = 0; i < nonZeroConstants.length; ++i)
        periodCurves.push(nonZeroConstants[i]!);
      const periodSum: IAutoMovieStagedCurve = sumPlain(periodCurves, stated);
      const rises: Float64Array = new Float64Array(repeated.length);
      for (let i: number = 0; i < repeated.length; ++i)
        rises[i] = repeated[i]!.repeats!.rise[0]!;
      return {
        ...periodSum,
        repeats: {
          count: refCount,
          rise: Float64Array.of(sumRising(rises, repeated.length)),
        },
      };
    }
    const joint = commonPeriod(curves, refStart, refFullEnd, stated);
    if (joint) return joint;
  }

  const expanded: IAutoMovieStagedCurve[] = new Array(curves.length);
  for (let i: number = 0; i < curves.length; ++i)
    expanded[i] = unrollPieces(curves[i]!);
  return sumPlain(expanded, stated);
}

/**
 * The greatest common divisor of the pass counts is how often the whole
 * pattern comes back. A common binary grid wider than the join tolerance
 * makes every shifted knot and interval exact, so no stated second can
 * change a merge in just one pass. Other grids keep the expanded calculation.
 */
function commonPeriod(
  curves: readonly IAutoMovieStagedCurve[],
  start: number,
  end: number,
  stated: Iterable<number>,
): IAutoMovieStagedCurve | null {
  const scale: number = 2 ** 29;
  const duration: number = end - start;
  if (!(duration > 0) || !Number.isSafeInteger(duration * scale) ||
    !Number.isSafeInteger(end * scale)) return null;
  let count: number = 0;
  for (const { times, repeats, terminal } of curves) {
    if (times[0] !== start || terminal !== undefined) return null;
    const last: number = times[times.length - 1]!;
    if (!repeats) {
      if (last !== end) return null;
      continue;
    }
    if (!Number.isSafeInteger(repeats.count) || repeats.count < 1 ||
      repeats.rise[0] !== 0 || (last - start) * repeats.count !== duration)
      return null;
    for (const time of times)
      if (!Number.isSafeInteger(time * scale)) return null;
    let passes: number = repeats.count;
    while (passes > 0) {
      const left: number = count % passes;
      count = passes;
      passes = left;
    }
    if (count === 1) return null;
  }
  const period: IAutoMovieStagedCurve[] = curves.map((curve) =>
    curve.repeats
      ? unrollPieces({
          ...curve,
          repeats: { count: curve.repeats.count / count, rise: curve.repeats.rise },
        })
      : constantPieces(curve.coefficients[0]!, start, start + duration / count),
  );
  return {
    ...sumPlain(period, stated),
    repeats: { count, rise: Float64Array.of(0) },
  };
}

function isConstantCurve(curve: IAutoMovieStagedCurve): boolean {
  return (
    curve.repeats === undefined &&
    curve.times.length === 2 &&
    curve.coefficients[1] === 0 &&
    curve.coefficients[2] === 0 &&
    curve.coefficients[3] === 0
  );
}

/** Normalize `-0` coefficients and repeat rise to `+0` so `+ 0` parity holds bit-for-bit. */
function normalizeZeroCurve(
  curve: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  let hasNegZero: boolean = false;
  for (let i: number = 0; i < curve.coefficients.length; ++i) {
    if (Object.is(curve.coefficients[i], -0)) {
      hasNegZero = true;
      break;
    }
  }
  const riseNegZero: boolean =
    curve.repeats !== undefined && Object.is(curve.repeats.rise[0], -0);
  if (!hasNegZero && !riseNegZero) return curve;
  const coefficients: Float64Array = hasNegZero
    ? Float64Array.from(curve.coefficients, (v) => 0 + v)
    : curve.coefficients;
  return {
    ...curve,
    coefficients,
    ...(curve.repeats === undefined
      ? {}
      : {
          repeats: {
            count: curve.repeats.count,
            rise: riseNegZero
              ? Float64Array.from(curve.repeats.rise, (v) => 0 + v)
              : curve.repeats.rise,
          },
        }),
  };
}

function sumPlain(
  curves: readonly IAutoMovieStagedCurve[],
  stated: Iterable<number>,
): IAutoMovieStagedCurve {
  const times: Float64Array = joinKnots(
    curves.map((curve) => curve.times),
    stated,
  );
  const nPieces: number = times.length - 1;
  const nCurves: number = curves.length;
  const sums: Float64Array = new Float64Array(4 * nPieces);
  const at: Int32Array = new Int32Array(nCurves);
  const cubic: Float64Array = new Float64Array(4);
  const buf0: Float64Array = new Float64Array(nCurves);
  const buf1: Float64Array = new Float64Array(nCurves);
  const buf2: Float64Array = new Float64Array(nCurves);
  const buf3: Float64Array = new Float64Array(nCurves);
  for (let piece: number = 0; piece < nPieces; ++piece) {
    const start: number = times[piece]!;
    const end: number = times[piece + 1]!;
    let active: number = 0;
    for (let index: number = 0; index < nCurves; ++index) {
      const { times: own, coefficients } = curves[index]!;
      if (atJoinedKnot(own[own.length - 1]!, start, end) ||
        !atJoinedKnot(own[0]!, start, end)) continue;
      let cursor: number = at[index]!;
      while (
        cursor < own.length - 2 &&
        atJoinedKnot(own[cursor + 1]!, start, end)
      )
        ++cursor;
      at[index] = cursor;
      AutoMovieGeometryCubicPieceOperations.restartCubicPiece(
        cubic,
        0,
        coefficients,
        4 * cursor,
        start - own[cursor]!,
      );
      buf0[active] = cubic[0]!;
      buf1[active] = cubic[1]!;
      buf2[active] = cubic[2]!;
      buf3[active] = cubic[3]!;
      ++active;
    }
    const base: number = 4 * piece;
    sums[base] = sumRising(buf0, active);
    sums[base + 1] = sumRising(buf1, active);
    sums[base + 2] = sumRising(buf2, active);
    sums[base + 3] = sumRising(buf3, active);
  }
  return scalarPieces(times, sums);
}

/** Add the first `count` numbers of `buf` in rising order so curve order changes no bit. */
function sumRising(buf: Float64Array, count: number): number {
  if (count === 0) return 0;
  if (count === 1) return 0 + buf[0]!;
  if (count === 2) return 0 + buf[0]! + buf[1]!;
  if (count === 3) {
    let a: number = buf[0]!;
    let b: number = buf[1]!;
    let c: number = buf[2]!;
    if (a > b) {
      const t: number = a;
      a = b;
      b = t;
    }
    if (b > c) {
      const t: number = b;
      b = c;
      c = t;
    }
    if (a > b) {
      const t: number = a;
      a = b;
      b = t;
    }
    return 0 + a + b + c;
  }
  if (count <= 16) {
    for (let i: number = 1; i < count; ++i) {
      const key: number = buf[i]!;
      let j: number = i - 1;
      while (j >= 0 && buf[j]! > key) {
        buf[j + 1] = buf[j]!;
        --j;
      }
      buf[j + 1] = key;
    }
  } else {
    buf.subarray(0, count).sort();
  }
  let sum: number = 0;
  for (let i: number = 0; i < count; ++i) sum += buf[i]!;
  return sum;
}

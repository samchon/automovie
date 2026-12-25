import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { joinKnots } from "./joinKnots";
import { scalarPieces } from "./scalarPieces";

/**
 * Add curves of one number up. Outside its own seconds a curve adds nothing.
 *
 * Between two knots of the union every curve is one cubic, so the sum is exact. The numbers of
 * each power are added in rising order, so the order of the curves changes no bit.
 *
 * @param stated Seconds that keep every bit when another knot lies on them.
 */
export function sumPieces(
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
    const middle: number = (start + times[piece + 1]!) / 2;
    let active: number = 0;
    for (let index: number = 0; index < nCurves; ++index) {
      const { times: own, coefficients } = curves[index]!;
      if (middle < own[0]! || middle > own[own.length - 1]!) continue;
      let cursor: number = at[index]!;
      while (cursor < own.length - 2 && own[cursor + 1]! <= middle) ++cursor;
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
  if (count === 1) return buf[0]!;
  if (count === 2) return buf[0]! + buf[1]!;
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
    return a + b + c;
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

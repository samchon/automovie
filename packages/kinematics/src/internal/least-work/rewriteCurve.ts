import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveEnd } from "../staged-motion/curveEnd";
import { isOneSecond } from "../curve-writing/isOneSecond";

/**
 * Write a curve on other knots, which hold all of its own between their ends.
 *
 * Walks the curve with a single advancing cursor in linear time. A piece that begins
 * where it began before keeps its numbers to the last bit. Outside the times of the curve
 * its pieces stand still.
 */
export function rewriteCurve(
  curve: IAutoMovieStagedCurve,
  times: Float64Array,
): IAutoMovieStagedCurve {
  const width: number = curve.width;
  const outPieces: number = times.length - 1;
  const coefficients: Float64Array = new Float64Array(4 * width * outPieces);
  const srcTimes: Float64Array = curve.times;
  const srcCoeffs: Float64Array = curve.coefficients;
  const srcPieces: number = srcTimes.length - 1;
  const passes: number = curve.repeats?.count ?? 1;
  const rise: Float64Array | undefined = curve.repeats?.rise;
  const curveStart: number = srcTimes[0]!;
  const period: number = srcTimes[srcPieces]! - curveStart;
  const finish = curveEnd(curve);

  let pass: number = 0;
  let piece: number = 0;
  let positioned: boolean = false;
  let endValues: Float64Array | null = null;
  const getEndValues = (): Float64Array => {
    if (endValues !== null) return endValues;
    endValues = new Float64Array(width);
    const lastSpan: number = srcTimes[srcPieces]! - srcTimes[srcPieces - 1]!;
    for (let c: number = 0; c < width; ++c) {
      endValues[c] =
        (curve.terminal?.[c] ?? Cubic.cubicValue(srcCoeffs, 4 * (width * (srcPieces - 1) + c), lastSpan)) +
        (passes - 1) * (rise?.[c] ?? 0);
    }
    return endValues;
  };

  for (let out: number = 0; out < outPieces; ++out) {
    const a: number = times[out]!;
    const b: number = times[out + 1]!;
    const dstBase: number = 4 * width * out;
    if (b <= curveStart || (a < curveStart && !isOneSecond(a, curveStart))) {
      for (let c: number = 0; c < width; ++c)
        coefficients[dstBase + 4 * c] = srcCoeffs[4 * c]!;
      continue;
    }
    if (a >= finish || (!curve.terminal && isOneSecond(a, finish))) {
      const ends: Float64Array = getEndValues();
      for (let c: number = 0; c < width; ++c)
        coefficients[dstBase + 4 * c] = ends[c]!;
      continue;
    }
    if (!positioned) {
      positioned = true;
      if (passes > 1 && period > 0 && a > curveStart) {
        pass = Math.min(passes - 1, Math.floor((a - curveStart) / period));
      }
    }
    const mid: number = a + (b - a) / 2;
    let knotStart: number = pass === 0 ? srcTimes[piece]! : Cubic.curveKnotSecond(srcTimes, piece, pass);
    let knotEnd: number = pass === 0 ? srcTimes[piece + 1]! : Cubic.curveKnotSecond(srcTimes, piece + 1, pass);
    while (pass < passes - 1 || piece < srcPieces - 1) {
      if (knotEnd > mid && !isOneSecond(knotEnd, a)) break;
      ++piece;
      if (piece === srcPieces) {
        piece = 0;
        ++pass;
      }
      knotStart = knotEnd;
      knotEnd = pass === 0 ? srcTimes[piece + 1]! : Cubic.curveKnotSecond(srcTimes, piece + 1, pass);
    }
    const elapsed: number = isOneSecond(a, knotStart) ? 0 : Math.max(0, a - knotStart);
    if (elapsed === 0 && pass === 0) {
      const srcBase: number = 4 * width * piece;
      coefficients.set(srcCoeffs.subarray(srcBase, srcBase + 4 * width), dstBase);
    } else {
      for (let c: number = 0; c < width; ++c) {
        Cubic.restartCubicPiece(
          coefficients,
          dstBase + 4 * c,
          srcCoeffs,
          4 * (width * piece + c),
          elapsed,
        );
        if (pass > 0 && rise !== undefined)
          coefficients[dstBase + 4 * c]! += pass * rise[c]!;
      }
    }
  }
  return { kind: curve.kind, width: curve.width, times, coefficients };
}

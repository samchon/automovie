import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { coverTime } from "../curve-writing/coverTime";
import { isOneSecond } from "../curve-writing/isOneSecond";
import { curveEnd } from "../staged-motion/curveEnd";
import { addCurves } from "./addCurves";
import { chainCurves } from "./chainCurves";

/**
 * Add a correction to a curve inside one interval.
 *
 * Pieces that lie outside keep their numbers to the last bit and are copied as contiguous
 * blocks without scanning or restarting unaffected pieces. One that the interval cuts
 * goes on behind it as the same cubic from another begin, up to rounding.
 */
export function correctCurve(
  curve: IAutoMovieStagedCurve,
  correction: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  const { times, coefficients, width } = curve;
  const nPieces: number = times.length - 1;
  if (
    curve.repeats === undefined &&
    correction.repeats === undefined &&
    nPieces >= 1 &&
    end > start
  ) {
    const curveFirst: number = times[0]!;
    const curveLast: number = times[nPieces]!;
    if (start >= curveFirst && end <= curveLast) {
      // Locate the piece covering `start` and the piece covering `end` in O(log n) reads.
      const leftPiece: number = locateFloor(times, start);
      const rightPiece: number = locateCeil(times, end);
      const leftStart: number = times[leftPiece]!;
      const rightEnd: number = times[rightPiece]!;
      const splitLeft: boolean = start > leftStart && !isOneSecond(start, leftStart);
      const splitRight: boolean = end < rightEnd && !isOneSecond(end, rightEnd);
      const stride: number = 4 * width;

      // Slice only the overlapping portion of `curve` for `addCurves`.
      const overlapCurve: IAutoMovieStagedCurve = {
        kind: curve.kind,
        width,
        times: times.subarray(leftPiece, rightPiece + 1),
        coefficients: coefficients.subarray(stride * leftPiece, stride * rightPiece),
      };
      const added: IAutoMovieStagedCurve = addCurves(
        coverTime(overlapCurve, { start, end }),
        coverTime(correction, { start, end }),
      );

      const prefixPieces: number = leftPiece + (splitLeft ? 1 : 0);
      const addedPieces: number = added.times.length - 1;
      const suffixAfterSplit: number = nPieces - rightPiece;
      const suffixPieces: number = (splitRight ? 1 : 0) + suffixAfterSplit;
      const totalPieces: number = prefixPieces + addedPieces + suffixPieces;

      const outTimes: Float64Array = new Float64Array(totalPieces + 1);
      const outCoeffs: Float64Array = new Float64Array(stride * totalPieces);

      // Copy untouched prefix pieces as one contiguous block.
      if (leftPiece > 0) {
        outTimes.set(times.subarray(0, leftPiece + 1), 0);
        outCoeffs.set(coefficients.subarray(0, stride * leftPiece), 0);
      } else {
        outTimes[0] = leftStart;
      }
      if (splitLeft) {
        // Left sub-piece [leftStart, start] keeps original piece coefficients verbatim.
        outTimes[leftPiece + 1] = start;
        outCoeffs.set(
          coefficients.subarray(stride * leftPiece, stride * (leftPiece + 1)),
          stride * leftPiece,
        );
      }

      // Copy corrected middle pieces.
      outTimes.set(added.times, prefixPieces);
      outCoeffs.set(added.coefficients, stride * prefixPieces);

      // Copy restarted right sub-piece if `end` falls inside piece `rightPiece - 1`.
      let cursorPiece: number = prefixPieces + addedPieces;
      if (splitRight) {
        const cutPiece: number = rightPiece - 1;
        const cutOrigin: number = times[cutPiece]!;
        const elapsed: number = end - cutOrigin;
        outTimes[cursorPiece] = end;
        outTimes[cursorPiece + 1] = rightEnd;
        for (let c: number = 0; c < width; ++c) {
          Cubic.restartCubicPiece(
            outCoeffs,
            stride * cursorPiece + 4 * c,
            coefficients,
            stride * cutPiece + 4 * c,
            elapsed,
          );
        }
        ++cursorPiece;
      }

      // Copy untouched suffix pieces as one contiguous block.
      if (suffixAfterSplit > 0) {
        outTimes.set(times.subarray(rightPiece, nPieces + 1), cursorPiece);
        outCoeffs.set(coefficients.subarray(stride * rightPiece), stride * cursorPiece);
      }
      return { kind: curve.kind, width, times: outTimes, coefficients: outCoeffs };
    }
  }

  const [first, last]: readonly [number, number] = [
    Math.min(start, times[0]!),
    Math.max(end, curveEnd(curve)),
  ];
  return chainCurves([
    ...(first < start ? [coverTime(curve, { start: first, end: start })] : []),
    addCurves(
      coverTime(curve, { start, end }),
      coverTime(correction, { start, end }),
    ),
    ...(end < last ? [coverTime(curve, { start: end, end: last })] : []),
  ]);
}

/** Greatest knot index `i` in `0..times.length-2` with `times[i] <= t` (snapping within `isOneSecond`). */
function locateFloor(times: Float64Array, t: number): number {
  let lo: number = 0;
  let hi: number = times.length - 1;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >>> 1;
    if (times[mid]! <= t) lo = mid;
    else hi = mid;
  }
  if (hi < times.length - 1 && isOneSecond(times[hi]!, t)) return hi;
  return lo;
}

/** Smallest knot index `i` in `1..times.length-1` with `times[i] >= t` (snapping within `isOneSecond`). */
function locateCeil(times: Float64Array, t: number): number {
  let lo: number = 0;
  let hi: number = times.length - 1;
  while (hi - lo > 1) {
    const mid: number = (lo + hi) >>> 1;
    if (times[mid]! < t) lo = mid;
    else hi = mid;
  }
  if (lo > 0 && isOneSecond(times[lo]!, t)) return lo;
  return hi;
}

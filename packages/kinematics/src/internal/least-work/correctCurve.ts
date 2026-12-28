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

/** Merge disjoint corrections of one number, copying each untouched gap once. */
export function correctCurves(
  curve: IAutoMovieStagedCurve,
  corrections: readonly { curve: IAutoMovieStagedCurve; interval: IAutoMovieMotionInterval }[],
): IAutoMovieStagedCurve {
  const serial = (): IAutoMovieStagedCurve => corrections.reduce(
    (sum, one) => correctCurve(sum, one.curve, one.interval),
    curve,
  );
  const { times, width, kind } = curve;
  if (corrections.length < 2 || curve.repeats !== undefined || times.length < 2)
    return serial();
  const order = corrections.map((one, priority) => ({ ...one, priority }))
    .sort((a, b) => a.interval.start - b.interval.start);
  const stride = 4 * width;
  const parts: IAutoMovieStagedCurve[] = [];
  // The closest earlier cut made before this one supplies the restarted cubic.
  // Keeping that order of restarts preserves the low bits even for shuffled edits.
  const cuts: { priority: number; tail: IAutoMovieStagedCurve | undefined }[] = [];
  let cursor = times[0]!;
  for (const [index, { interval, curve: added, priority }] of order.entries()) {
    const { start, end } = interval;
    const left = locateFloor(times, start);
    const right = locateCeil(times, end);
    // Snapped borders and repeated curves can change which knots exist after a cut.
    if (added.repeats !== undefined || start < cursor || end > times.at(-1)! ||
        isOneSecond(start, end) || near(cursor, start) ||
        near(times[left]!, start) || near(times[left + 1]!, start) ||
        near(times[right - 1]!, end) || near(times[right]!, end))
      return serial();
    gap(start);
    while (cuts.length && cuts.at(-1)!.priority > priority) cuts.pop();
    const previous = cuts.at(-1)?.tail;
    const base = block(curve, left, right);
    const next = order[index + 1];
    const join = next !== undefined && next.priority < priority && next.interval.start === end;
    const restart = previous !== undefined && previous.times[0]! > times[left]!;
    const knots = restart || join ? base.times.slice() : base.times;
    const rows = restart ? base.coefficients.slice() : base.coefficients;
    if (restart) {
      knots[0] = previous.times[0]!;
      rows.set(previous.coefficients);
    }
    if (join) knots[knots.length - 1] = end;
    const changed = correctCurve({ kind, width, times: knots, coefficients: rows }, added, interval);
    const last = changed.times.length - 1;
    if (changed.times[last]! < end) return serial();
    const split = changed.times[last]! > end;
    parts.push(block(changed, changed.times[0] === start ? 0 : 1, split ? last - 1 : last));
    cuts.push({ priority, tail: split ? block(changed, last - 1, last) : undefined });
    cursor = end;
  }
  gap(times.at(-1)!);
  return chainCurves(parts);

  function gap(end: number): void {
    const tail = cuts.at(-1)?.tail;
    if (tail !== undefined && cursor < end) {
      const stop = Math.min(end, tail.times[1]!);
      parts.push({ ...tail, times: Float64Array.of(cursor, stop) });
      cursor = stop;
    }
    if (cursor >= end) return;
    const raw = block(curve, locateFloor(times, cursor), locateCeil(times, end));
    const knots = raw.times.slice();
    knots[knots.length - 1] = end;
    parts.push({ ...raw, times: knots });
  }

  function block(source: IAutoMovieStagedCurve, first: number, last: number): IAutoMovieStagedCurve {
    return {
      kind, width,
      times: source.times.subarray(first, last + 1),
      coefficients: source.coefficients.subarray(stride * first, stride * last),
    };
  }

  function near(a: number, b: number): boolean {
    return a !== b && isOneSecond(a, b);
  }
}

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

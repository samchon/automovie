import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations as Cubic,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/** Share of its size by which a value that does not change may differ through rounding. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/** Whether any component of a curve changes within an interval. */
export function changesDuring(
  curve: IAutoMovieStagedCurve,
  interval: IAutoMovieMotionInterval,
): boolean {
  const { times, width, repeats } = curve;
  if (repeats !== undefined) {
    for (let c: number = 0; c < repeats.rise.length; ++c)
      if (repeats.rise[c] !== 0) return true;
    const last: number = times.length - 2;
    return last >= 0 && checkRange(curve, 0, last, interval.start, interval.end, true, width);
  }
  const last: number = times.length - 2;
  if (last < 0) return false;
  const { start, end } = interval;
  let firstPiece: number = 0;
  let lastPiece: number = last;
  if (last > 0) {
    let lo: number = 0;
    let hi: number = last;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      const begin: number = times[mid]!;
      if (begin + (times[mid + 1]! - begin) <= start) lo = mid + 1;
      else hi = mid;
    }
    firstPiece = lo;
    if (!Number.isNaN(end)) {
      lo = 0;
      hi = last;
      while (lo < hi) {
        const mid: number = (lo + hi + 1) >>> 1;
        if (times[mid]! < end) lo = mid;
        else hi = mid - 1;
      }
      lastPiece = lo;
    }
    if (firstPiece > lastPiece) return false;
  }
  return checkRange(curve, firstPiece, lastPiece, start, end, false, width);
}

/**
 * Monotone-cursor variant of {@link changesDuring} for callers sweeping sorted subintervals.
 *
 * Advances `cursors[slot]` to the first overlapping piece for `start` in amortized O(1) time
 * for non-repeating curves, preserving exact endpoint, extrapolation and repeat semantics.
 */
export function changesDuringFrom(
  curve: IAutoMovieStagedCurve,
  start: number,
  end: number,
  cursors: Int32Array,
  slot: number,
): boolean {
  const { times, width, repeats } = curve;
  if (repeats !== undefined) {
    for (let c: number = 0; c < repeats.rise.length; ++c)
      if (repeats.rise[c] !== 0) return true;
    const last: number = times.length - 2;
    return last >= 0 && checkRange(curve, 0, last, start, end, true, width);
  }
  const last: number = times.length - 2;
  if (last < 0) return false;
  let firstPiece: number = cursors[slot]!;
  if (firstPiece > last) firstPiece = last;
  if (firstPiece > 0) {
    const prevBegin: number = times[firstPiece - 1]!;
    if (!(prevBegin + (times[firstPiece]! - prevBegin) <= start)) {
      let lo: number = 0;
      let hi: number = firstPiece;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        const begin: number = times[mid]!;
        if (begin + (times[mid + 1]! - begin) <= start) lo = mid + 1;
        else hi = mid;
      }
      firstPiece = lo;
    }
  }
  while (firstPiece < last) {
    const begin: number = times[firstPiece]!;
    if (begin + (times[firstPiece + 1]! - begin) <= start) ++firstPiece;
    else break;
  }
  cursors[slot] = firstPiece;

  let lastPiece: number;
  if (Number.isNaN(end)) {
    lastPiece = last;
  } else if (firstPiece > 0 && times[firstPiece]! >= end) {
    return false;
  } else {
    lastPiece = firstPiece;
    while (lastPiece < last && times[lastPiece + 1]! < end) ++lastPiece;
  }
  return checkRange(curve, firstPiece, lastPiece, start, end, false, width);
}

function checkRange(
  { times, coefficients, terminal, repeats: passes }: IAutoMovieStagedCurve,
  firstPiece: number,
  lastPiece: number,
  start: number,
  end: number,
  repeats: boolean,
  width: number,
): boolean {
  // A phase beginning at the jump sees only the hold. A phase ending
  // there sees only the final piece. Check both values when it straddles
  // the jump, including a constant curve that ends partway through.
  const last = terminal && Cubic.curveKnotSecond(times, times.length - 1, (passes?.count ?? 1) - 1);
  const hold = last !== undefined && start < last && last < end ? terminal : undefined;
  for (let c: number = 0; c < width; ++c) {
    let least: number = hold?.[c] ?? Infinity;
    let greatest: number = hold?.[c] ?? -Infinity;
    for (let piece: number = firstPiece; piece <= lastPiece; ++piece) {
      const begin: number = times[piece]!;
      const length: number = times[piece + 1]! - begin;
      const from: number = repeats
        ? 0
        : Math.min(length, Math.max(0, start - begin));
      const to: number = repeats
        ? length
        : Math.min(length, Math.max(from, end - begin));
      const range = Cubic.cubicRange(
        coefficients,
        4 * (width * piece + c),
        from,
        to,
      );
      if (range.least < least) least = range.least;
      if (range.greatest > greatest) greatest = range.greatest;
      if (
        greatest - least >
        ROUNDING * Math.max(1, Math.abs(least), Math.abs(greatest))
      )
        return true;
    }
  }
  return false;
}

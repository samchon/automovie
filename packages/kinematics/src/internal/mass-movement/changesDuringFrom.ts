import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { curveRangeChanges } from "./curveRangeChanges";

/**
 * Check a curve for changes while sweeping sorted subintervals.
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
    return last >= 0 && curveRangeChanges(curve, 0, last, start, end, true, width);
  }
  const last: number = times.length - 2;
  if (last < 0) return false;
  let firstPiece: number = cursors[slot]!;
  if (firstPiece > last) firstPiece = last;
  if (firstPiece > 0) {
    const prevBegin: number = times[firstPiece - 1]!;
    if (prevBegin + (times[firstPiece]! - prevBegin) > start) {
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

  if (firstPiece > 0 && times[firstPiece]! >= end) return false;
  let lastPiece: number = firstPiece;
  while (lastPiece < last && times[lastPiece + 1]! < end) ++lastPiece;
  return curveRangeChanges(curve, firstPiece, lastPiece, start, end, false, width);
}

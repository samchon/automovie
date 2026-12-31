import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { curveRangeChanges } from "./curveRangeChanges";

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
    return last >= 0 && curveRangeChanges(curve, 0, last, interval.start, interval.end, true, width);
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
    lo = 0;
    hi = last;
    while (lo < hi) {
      const mid: number = (lo + hi + 1) >>> 1;
      if (times[mid]! < end) lo = mid;
      else hi = mid - 1;
    }
    lastPiece = lo;
    if (firstPiece > lastPiece) return false;
  }
  return curveRangeChanges(curve, firstPiece, lastPiece, start, end, false, width);
}

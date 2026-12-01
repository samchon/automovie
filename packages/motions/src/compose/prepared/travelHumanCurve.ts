import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { rangeHumanSegment } from "./rangeHumanSegment";

/*
 * How far a curve can travel between two seconds, never less than it does: each
 * segment's Bernstein range there, its values' ranges combined as a vector's. A
 * rotation curve travels in radians, since two rotation vectors of one origin
 * lie no farther apart in angle than in length.
 */
export function travelHumanCurve(
  curve: IAutoMovieMotionHumanPreparedCurve,
  from: number,
  to: number,
): number {
  const values: number = curve.width === 4 ? 3 : curve.width;
  let travel: number = 0;
  for (let s: number = 0; s + 1 < curve.times.length; ++s) {
    const start: number = Math.max(from, curve.times[s]!);
    const end: number = Math.min(to, curve.times[s + 1]!);
    if (end <= start) continue;
    let squared: number = 0;
    for (let v: number = 0; v < values; ++v)
      squared += rangeHumanSegment(curve, s, v, start, end) ** 2;
    travel += Math.sqrt(squared);
  }
  return travel;
}

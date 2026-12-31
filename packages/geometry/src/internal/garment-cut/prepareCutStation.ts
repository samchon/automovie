import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Prepare the place at a way along a line, in metres from its start.
 *
 * Each chord is measured once, in the order in which `cutLength` adds them, and a place is
 * found by halving. At a corner it is the corner itself, and beyond the end it is the end.
 *
 * `total` is the length of the line, the same sum of chords in the same order.
 */
export function prepareCutStation(
  points: readonly IAutoMovieVector2[],
): ((distance: number) => IAutoMovieVector2) & { readonly total: number } {
  const chords: Float64Array = new Float64Array(points.length);
  /** The way from the start to each point. */
  const passed: Float64Array = new Float64Array(points.length);
  for (let i: number = 1; i < points.length; ++i) {
    const a: IAutoMovieVector2 = points[i - 1]!;
    const b: IAutoMovieVector2 = points[i]!;
    chords[i] = hypotBinary64(b.x - a.x, b.y - a.y);
    passed[i] = passed[i - 1]! + chords[i]!;
  }
  const station = (distance: number): IAutoMovieVector2 => {
    if (distance === 0) return points[0]!;
    // The first point that lies farther along than the asked place.
    let next: number = 1;
    let high: number = points.length;
    while (next < high) {
      const middle: number = Math.floor((next + high) / 2);
      if (distance < passed[middle]!) high = middle;
      else next = middle + 1;
    }
    if (next >= points.length) return points[points.length - 1]!;
    const a: IAutoMovieVector2 = points[next - 1]!;
    const b: IAutoMovieVector2 = points[next]!;
    // The sum of the chords is rounded, so the rest can exceed its own chord.
    const share: number = Math.min(1, (distance - passed[next - 1]!) / chords[next]!);
    return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
  };
  return Object.assign(station, { total: points.length ? passed[points.length - 1]! : 0 });
}

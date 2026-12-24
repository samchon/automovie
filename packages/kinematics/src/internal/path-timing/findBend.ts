import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingTrack } from "./ITimingTrack";
import { JERK_CLOSENESS } from "./JERK_CLOSENESS";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";
import { slopeAt } from "./slopeAt";

/**
 * The first parameter at which the change of a track's slope jumps and the way does not
 * rest, or `null`.
 *
 * The acceleration then jumps there at any speed, so no change of it is bounded. A curve
 * that was fitted through places and slopes has small jumps between all its pieces. They
 * count as errors of the fit. The slope itself is measured too, because a way that is laid
 * over its length has a slope that hardly changes.
 */
export function findBend(
  track: ITimingTrack,
  rests: readonly AutoMovieKinematicsPathTiming.IRest[],
): number | null {
  const { knots }: ITimingTrack = track;
  const ends: readonly (readonly [first: number, last: number])[] = Array.from(knots.subarray(1), (
    to: number,
    piece: number,
  ): readonly [number, number] =>
    [slopeAt(track, piece, knots[piece])[1], slopeAt(track, piece, to)[1]]);
  const greatest: number = ends.reduce(
    (
      most: number,
      [first, last]: readonly [number, number],
      piece: number,
    ): number =>
      Math.max(
        most,
        Math.abs(first),
        Math.abs(last),
        Math.abs(slopeAt(track, piece, knots[piece])[0]),
      ),
    0,
  );
  for (let piece: number = 1; piece < ends.length; ++piece)
    if (Math.abs(ends[piece][0] - ends[piece - 1][1]) > JERK_CLOSENESS * greatest &&
      !rests.some(({ at }): boolean => Math.abs(at - knots[piece]) <= PLACE_ROUNDING)) return knots[piece];
  return null;
}

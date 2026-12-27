import type { IPlainRange } from "./IPlainRange";
import type { ITimingTrack } from "./ITimingTrack";
import { slopeRange } from "./slopeRange";

/**
 * Least slope of a number that is timed over its length, a share of the greatest one.
 *
 * Below it the pieces over a length become short and many, and the mean over a window
 * takes over.
 */
const LEAST_SLOPE = 1 / 10;

/**
 * Whether a fastest pace is laid over the length of its only limited curve.
 *
 * A place and an attitude have a length anyway. A number has one where it never turns
 * back. The rig can state several limits of that same number on separate tracks.
 */
export function isOneLength(
  tracks: readonly ITimingTrack[],
  from: number,
  to: number,
): boolean {
  if (tracks.length === 0) return false;
  const [track]: readonly ITimingTrack[] = tracks;
  if (track.along) return tracks.length === 1;
  // Separate copies of a curve describe the same motion after storage.
  const same = (a: Float64Array, b: Float64Array): boolean =>
    a === b ||
      (a.length === b.length &&
      a.every((value, i) => Object.is(value, b[i])));
  if (tracks.some((other) =>
    other.along || !same(track.knots, other.knots) || !same(track.cubics, other.cubics),
  )) return false;
  const { least, greatest }: IPlainRange = slopeRange(track, from, to);
  return least > 0
    ? least >= LEAST_SLOPE * greatest
    : greatest < 0 && greatest <= LEAST_SLOPE * least;
}

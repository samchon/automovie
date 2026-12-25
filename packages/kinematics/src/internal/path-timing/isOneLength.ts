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
 * back: what it has gone. That way is straight, so a limit of the change of acceleration
 * is kept in the least time. Without that limit the two sweeps are cheaper for a number.
 */
export function isOneLength(
  tracks: readonly ITimingTrack[],
  from: number,
  to: number,
): boolean {
  if (tracks.length !== 1) return false;
  const [track]: readonly ITimingTrack[] = tracks;
  if (track.along) return true;
  if (track.jerk === Infinity) return false;
  const { least, greatest }: IPlainRange = slopeRange(track, from, to);
  return least > 0
    ? least >= LEAST_SLOPE * greatest
    : greatest < 0 && greatest <= LEAST_SLOPE * least;
}

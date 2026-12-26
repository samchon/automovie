/** Greatest value of a cubic that goes from 0 to 0 with the rate 1 at one end, in its length. */
const SWING: number = 4 / 27;

/**
 * Tell over how many seconds a change of a rate may be taken, so that the value strays by no more
 * than its tolerance.
 *
 * @param change Part of the change that is taken on this side, in units of the tolerance per second.
 * @param room Seconds up to the next change.
 */
export function reachOfRate(
  change: number,
  tolerance: number,
  room: number,
): number {
  return Math.min(room, tolerance / (SWING * Math.abs(change)));
}

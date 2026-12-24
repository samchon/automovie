import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";

/**
 * The earliest moment that still calls something off, or `null` when none comes. At one
 * second it is the one with the smaller number.
 */
export function nextCut(
  cuts: readonly AutoMovieKinematicsMomentTimes.ICut[],
  seconds: Float64Array,
): number | null {
  let first: number | null = null;
  for (const { moment } of cuts) {
    if (Number.isNaN(seconds[moment])) continue;
    if (
      first === null ||
      seconds[moment] < seconds[first] ||
      (seconds[moment] === seconds[first] &&
      moment < first)
    )
      first = moment;
  }
  return first;
}

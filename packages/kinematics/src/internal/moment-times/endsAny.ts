import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";

/** Whether a moment calls something off that has begun and has not ended yet. */
export function endsAny(
  cuts: readonly AutoMovieKinematicsMomentTimes.ICut[],
  seconds: Float64Array,
  cut: number,
  tolerance: number,
): boolean {
  const second: number = seconds[cut];
  // An end that never comes is no number, and what waits for it is still in force.
  return cuts.some(({ moment, from, to, begins }): boolean =>
    moment === cut && seconds[begins ?? from] < second - tolerance && (Number.isNaN(seconds[to]) || seconds[to] > second));
}

import type { IAutoMovieResolvedPhase } from "@automovie/interface";

/** First ordered phase ending strictly after the given second, or the number of phases. */
export function firstPhaseEndingAfter(
  phases: readonly IAutoMovieResolvedPhase[],
  second: number,
): number {
  let left: number = 0;
  let right: number = phases.length;
  while (left < right) {
    const mid: number = Math.floor((left + right) / 2);
    if (phases[mid]!.interval.end <= second) left = mid + 1;
    else right = mid;
  }
  return left;
}

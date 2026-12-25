import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";

/**
 * Whether the caller hands a moment over as one that has passed.
 *
 * The end of the staging is no movement. When nobody stated it, it still follows what comes last.
 */
export function hasPassed(
  past: AutoMovieKinematicsMomentTimes.IPast | null | undefined,
  moment: number,
): boolean {
  return past !== null &&
    past !== undefined &&
    moment !== 1 &&
    past.seconds[moment] <= past.second;
}

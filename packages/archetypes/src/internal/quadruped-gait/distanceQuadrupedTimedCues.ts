import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * The plan's distance at a film second, within its length.
 */
export function distanceQuadrupedTimedCues(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  seconds: number,
): number {
  return Math.max(0, Math.min(plan.length, plan.at(seconds).distance));
}

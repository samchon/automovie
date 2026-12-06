import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * The fastest speed over a stretch of the plan, scanned every 10 ms.
 */
export function fastestQuadrupedTimedCues(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  from: number,
  to: number,
): number {
  const end: number = plan.when(to);
  let top: number = 0;
  for (let s: number = plan.when(from); s < end; s += 0.01)
    top = Math.max(top, plan.at(s).speed);
  return Math.max(top, plan.at(end).speed, 1e-9);
}

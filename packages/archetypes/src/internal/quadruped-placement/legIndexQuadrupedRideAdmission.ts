import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * The planned leg that owns a distance along the trajectory.
 * Parameter plan: The admitted plan.
 * Parameter distance: Metres along the path.
 * Returns: The zero-based leg index; the last leg past the end.
 */
export function legIndexQuadrupedRideAdmission(
  plan: Pick<AutoMovieArchetypeTrajectory.IPlan, "legSpans">,
  distance: number,
): number {
  let k: number = 0;
  while (
    k < plan.legSpans.length - 1 &&
    distance >= plan.legSpans[k]!.from + plan.legSpans[k]!.span
  )
    k++;
  return k;
}

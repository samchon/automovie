import type { IAutoMovieModelPhysics } from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";

/**
 * The normal coefficient of restitution that a model states, or null where it states none.
 * One out of its range is told and counts as the nearest in it.
 */
export function modelRestitution(
  impact: IAutoMovieModelPhysics["restitution"],
  path: readonly (string | number)[],
  issues: ModelIssues,
): number | null {
  if (impact === undefined) return null;
  if (typeof impact === "number") {
    if (impact < 0 || impact > 1)
      issues.tell("model.assembly", "range", path, "Expected a coefficient in [0,1].", impact);
    return Math.max(0, Math.min(1, impact));
  }
  if (
    impact.type !== "rebound" ||
    impact.drop <= 0 ||
    impact.rise < 0 ||
    impact.rise > impact.drop
  )
    issues.tell("model.assembly", "range", path, "Invalid drop or rebound height.");
  // Kinetic energy on either side is m g h, so the speed ratio is the square root of the height ratio.
  return impact.type === "rebound" && impact.drop > 0
    ? Math.sqrt(Math.max(0, Math.min(1, impact.rise / impact.drop)))
    : null;
}

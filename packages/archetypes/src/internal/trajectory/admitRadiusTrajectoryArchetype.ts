import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * Admit a trajectory for a support that cannot follow a path tighter than a
 * least radius, such as a car at its steering lock.
 */
export function admitRadiusTrajectoryArchetype(
  archetype: string,
  planned: AutoMovieArchetypeTrajectory.IPlan,
  least: number,
  reason: string,
): void {
  for (const bend of planned.bends)
    if (bend.radius < least)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: bend.radiusField,
        value: bend.radius,
        feasible: { kind: "range", minimum: least, maximum: null, unit: "m" },
        reason: `a ${bend.radius} m ${bend.radiusField.startsWith("samples") ? `bend at ${bend.time} s` : "turn"} ${reason}`,
        fix: "widen the turn to at least the least radius",
      });
}

import { AutoMovieEngineGravity } from "@automovie/engine";

import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/**
 * Admit a trajectory for a single-track vehicle that cannot lean beyond a
 * limit.
 */
export function admitLeanTrajectoryArchetype(
  archetype: string,
  trajectory: AutoMovieArchetypeTrajectory.ITrajectory | AutoMovieArchetypeTrajectory.IPlan,
  limit: number,
): void {
  const planned: AutoMovieArchetypeTrajectory.IPlan =
    trajectory.kind === "plan"
      ? trajectory
      : readArchetypeOperation(AutoMovieArchetypeTrajectory.plan(archetype, trajectory));
  const tangent: number = Math.tan(limit * AutoMovieArchetypeUnits.DEGREE);
  for (const bend of planned.bends) {
    const least: number =
      (bend.speed * bend.speed) / (AutoMovieEngineGravity.STANDARD * tangent);
    if (bend.radius >= least) continue;

    // At the cruising speed the turn is what an author widens; at a mark or a timed sample, the speed is what they lower.
    if (bend.speedField === "trajectory.cruise")
      throw createArchetypeError({
        kind: "parameter",
        archetype,
        axis: bend.radiusField,
        value: bend.radius,
        feasible: { kind: "range", minimum: least, maximum: null, unit: "m" },
        reason: `a ${bend.radius} m turn at ${bend.speed} m/s leans the ${archetype} past ${limit} degrees`,
        fix: "widen the turn or lower the cruising speed",
      });
    throw createArchetypeError({
      kind: "parameter",
      archetype,
      axis: bend.speedField,
      value: bend.speed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: Math.sqrt(
          AutoMovieEngineGravity.STANDARD * tangent * bend.radius,
        ),
        unit: "m/s",
      },
      reason: `a ${bend.radius} m bend at ${bend.speed} m/s at ${bend.time} s leans the ${archetype} past ${limit} degrees`,
      fix: "lower the speed there or widen the bend",
    });
  }
}

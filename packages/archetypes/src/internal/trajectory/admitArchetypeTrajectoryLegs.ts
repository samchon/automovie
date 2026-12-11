import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * The engine's plan, or its failure thrown as the archetype's refusal.
 *
 * @param archetype The name a refusal carries.
 * @param result The engine's result.
 * @returns The plan.
 * @throws {AutoMovieArchetypeRefusal} When the engine refused the trajectory.
 */
export function admitArchetypeTrajectoryLegs(
  archetype: string,
  result: IAutoMovieMotionTrajectory.IResult,
): IAutoMovieMotionTrajectory.IPlan {
  if (result.success) {
    if (result.value === null) throw new Error("Successful trajectory preparation returned no plan");
    return result.value;
  }
  const error: IAutoMovieMotionTrajectory.IError = result.errors[0]!;
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: error.path.slice("$input.".length),
    value: error.value,
    feasible:
      error.feasible === null
        ? null
        : {
            kind: "range",
            minimum: error.feasible.minimum,
            maximum: error.feasible.maximum,
            unit: error.feasible.unit,
          },
    reason: error.reason,
    fix: error.fix,
  });
}

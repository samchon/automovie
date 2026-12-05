import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * The engine's plan, or its failure thrown as the archetype's refusal.
 * Parameter archetype: The name a refusal carries.
 * Parameter result: The engine's result.
 * Returns: The plan.
 */
export function admitArchetypeTrajectoryLegs(
  archetype: string,
  result: IAutoMovieMotionTrajectory.IResult,
): IAutoMovieMotionTrajectory.IPlan {
  if (result.success) return result.plan;
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype,
    axis: result.axis,
    value: result.value,
    feasible:
      result.feasible === null
        ? null
        : {
            kind: "range",
            minimum: result.feasible.minimum,
            maximum: result.feasible.maximum,
            unit: result.feasible.unit,
          },
    reason: result.reason,
    fix: result.fix,
  });
}

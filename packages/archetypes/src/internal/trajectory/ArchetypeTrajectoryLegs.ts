import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/*
 * A trajectory of legs planned by the engine's `AutoMovieEngineMotionTrajectoryPlanner`, its
 * failure turned into the archetype's refusal with the same axis, value,
 * feasible range, reason and fix.
 *
 * `AutoMovieArchetypeTrajectory.plan` reads the plan.
 */
export namespace ArchetypeTrajectoryLegs {
  /*
   * A trajectory of legs made ready to sample, as `AutoMovieArchetypeTrajectory.plan`
   * documents it.
   * Parameter archetype: The name a refusal carries.
   * Parameter trajectory: The trajectory.
   * Returns: The plan.
   */
  export function plan(
    archetype: string,
    trajectory: AutoMovieArchetypeTrajectory.ITrajectory,
  ): AutoMovieArchetypeTrajectory.IPlan {
    return {
      ...admit(archetype, AutoMovieEngineMotionTrajectoryPlanner.plan(trajectory)),
      trajectory,
    };
  }

  /*
   * The engine's plan, or its failure thrown as the archetype's refusal.
   * Parameter archetype: The name a refusal carries.
   * Parameter result: The engine's result.
   * Returns: The plan.
   */
  export function admit(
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
}

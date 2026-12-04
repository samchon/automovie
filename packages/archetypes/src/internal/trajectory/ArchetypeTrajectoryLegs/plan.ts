import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";

import { admit } from "./admit";

/*
 * A trajectory of legs planned by the engine's `AutoMovieEngineMotionTrajectoryPlanner`, its
 * failure turned into the archetype's refusal with the same axis, value,
 * feasible range, reason and fix.
 *
 * `AutoMovieArchetypeTrajectory.plan` reads the plan.
 */
/**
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

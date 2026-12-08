import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { admitArchetypeTrajectoryLegs } from "./admitArchetypeTrajectoryLegs";

/*
 * A timed trajectory planned by the engine's `AutoMovieEngineMotionTrajectoryPlanner`, its
 * failure turned into the archetype's refusal.
 *
 * `AutoMovieArchetypeTrajectory.timed` is its one caller.
 */
/**
 * A timed trajectory made ready to sample, as `AutoMovieArchetypeTrajectory.timed`
 * documents it.
 *
 * @param archetype The name a refusal carries.
 * @param samples The samples.
 * @returns The plan.
 */
export function planArchetypeTrajectoryTimed(
  archetype: string,
  samples: readonly AutoMovieArchetypeTrajectory.ISample[],
): AutoMovieArchetypeTrajectory.IPlan {
  return {
    ...admitArchetypeTrajectoryLegs(
      archetype,
      AutoMovieEngineMotionTrajectoryPlanner.timed(samples),
    ),
    trajectory: { kind: "timed", samples },
  };
}

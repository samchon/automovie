import { AutoMovieEngineGravity } from "@automovie/engine";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * The lean a single-track vehicle holds on its trajectory: the angle from
 * upright at which gravity and the turn's centripetal pull balance.
 */
export function leanTrajectoryArchetype(state: AutoMovieArchetypeTrajectory.IState): number {
  const balance: number =
    Math.atan(
      (state.speed * state.speed * state.curvature) /
        AutoMovieEngineGravity.STANDARD,
    ) / AutoMovieArchetypeUnits.DEGREE;
  return state.reverse ? -balance : balance;
}

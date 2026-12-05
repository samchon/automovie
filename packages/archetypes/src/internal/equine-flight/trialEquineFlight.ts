import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IQuadrupedRideClockClock } from "../quadruped-placement/IQuadrupedRideClockClock";
import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import type { IEquineJumpTrial } from "./IEquineJumpTrial";
import type { IEquineObstacleSample } from "./IEquineObstacleSample";

/**
 * One trial assembly of a jump's ride, as the flight planner measures it: its
 * stride plan, its clock and its displayed parts at a second.
 * Parameter strides: The trial's stride plan.
 * Parameter clock: The trial's clock.
 * Parameter posed: The trial's pose function.
 * Parameter plan: The trajectory plan the trial rides.
 * Parameter centre: The animal's rest centre of mass, model metres.
 * Returns: The trial.
 */
export function trialEquineFlight<
  Affordance extends string,
  Dimension extends string,
>(
  strides: IQuadrupedStridePlanPlan,
  clock: IQuadrupedRideClockClock,
  posed: (
    state: AutoMovieArchetypeTrajectory.IState,
    seconds: number,
  ) => AutoMovieArchetypeRide.IPose<Affordance, Dimension>,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  centre: IAutoMovieVector3,
): IEquineJumpTrial {
  return {
    strides,
    clock,
    centre,
    sample: (seconds: number): IEquineObstacleSample => {
      const shown: AutoMovieArchetypeRide.IPose<Affordance, Dimension> = posed(
        plan.at(seconds),
        seconds,
      );
      const model: AutoMovieArchetype<Affordance, Dimension> = shown.archetype;
      return {
        parts: model.parts,
        cells: model.convexCells,
        placement: shown.placement,
      };
    },
  };
}

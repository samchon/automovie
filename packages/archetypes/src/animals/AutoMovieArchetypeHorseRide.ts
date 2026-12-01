import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { type AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedGait } from "./AutoMovieArchetypeQuadrupedGait";

/** A ride operation owned by the horse family. */
export namespace AutoMovieArchetypeHorseRide {
  /**
   * A horse going along a trajectory: `AutoMovieArchetypeQuadruped.ride` on the
   * horse's species, its timing `AutoMovieArchetypeEquineGait`'s measured
   * table, its gait changing at the horse's change points, and its bridle
   * nodding with its head in harness.
   *
   * @param horse The horse.
   * @param trajectory The trajectory its root follows; a leg may name the `gait` and
   *   the `lead` it is ridden at.
   * @param gait The gait of every stride whose leg names none; absent, the
   *   speed chooses it.
   * @returns The ride.
   * @throws {AutoMovieArchetypeRefusal} As `AutoMovieArchetypeQuadruped.ride`
   *   refuses.
   */
  export function ride(
    horse: AutoMovieArchetype<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >,
    trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory,
    gait?: AutoMovieArchetypeQuadrupedGait.Gait,
  ): AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > {
    return AutoMovieArchetypeQuadruped.ride(horse, trajectory, gait);
  }
}

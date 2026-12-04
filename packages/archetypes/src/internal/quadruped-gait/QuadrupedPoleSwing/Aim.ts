import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import type { IAim } from "../../equine-flight/EquineFlightClock";

/**
 * The hoof track's goal at a trajectory state and a swing share.
 */
export type Aim = (
  moment: AutoMovieArchetypeTrajectory.IState,
  amount: number,
  weight?: number,
) => IAim;

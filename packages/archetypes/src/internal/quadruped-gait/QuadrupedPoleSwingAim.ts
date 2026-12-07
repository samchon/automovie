import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IEquineFlightClockAim } from "../equine-flight/IEquineFlightClockAim";

/**
 * The hoof track's goal at a trajectory state and a swing share.
 */
export type QuadrupedPoleSwingAim = (
  moment: AutoMovieArchetypeTrajectory.IState,
  amount: number,
  weight?: number,
) => IEquineFlightClockAim;

import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { IQuadrupedRideClockHold } from "../quadruped-placement/IQuadrupedRideClockHold";

/*
 * The route a quadruped ride follows: an authored trajectory of legs, or a planned
 * trajectory such as a timed one ridden as given.
 */
/**
 * A ride's admitted route.
 */
export interface IQuadrupedTimedRouteRoute {
  /**
   * The plan the ride samples.
   */
  plan: AutoMovieArchetypeTrajectory.IPlan;
  /**
   * The trajectory of legs its admission and clock read.
   */
  trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory;

  /**
   * Each timed halt from its stop to the next departure, which holds the hoof
   * clock; none for a trajectory of legs.
   */
  holds: IQuadrupedRideClockHold[];
}

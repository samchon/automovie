import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** A place on the plan where a flight of a building turns. */
export interface IAutoMovieEnvironmentStairStop
  extends IAutoMovieEnvironmentPlanPoint {
  /**
   * Level way along the flight, half of it before this place and half behind,
   * metres. A corner is level as far as its inner border needs, also when this
   * states less.
   *
   * @minimum 0
   */
  landing?: number;

  /**
   * Radius of the bend on which the middle of the flight turns here, metres,
   * greater than half the width. The steps go on round it, so bends in turn make a
   * spiral. A smaller one is laid as a corner, with a finding. Absent, the flight
   * has a corner.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;
}

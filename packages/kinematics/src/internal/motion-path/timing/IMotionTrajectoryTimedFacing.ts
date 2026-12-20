/**
 * Which way a trajectory's root faces: its heading about `+Y` and its climb, both
 * degrees.
 */
export interface IMotionTrajectoryTimedFacing {
  /** Degrees about `+Y` from `+Z`, positive toward `+X`. */
  heading: number;

  /** Degrees above the floor, positive climbing. */
  climb: number;
}

import type { IHumanArmTrajectoryKnotRates } from "../IHumanArmTrajectoryKnotRates";

/**
 * The solve's iterate: each arm's coordinates at each waypoint, and where the
 * waypoints are knots on a finer grid, each knot's velocity and
 * acceleration.
 */
export interface IIterate {
  /**
   * Each arm's coordinates at each waypoint.
   */
  x: number[][][];
  /**
   * The knots' rates; absent where the waypoints are read themselves.
   */
  rates?: IHumanArmTrajectoryKnotRates;
}

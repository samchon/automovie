/*
 * A solved trajectory's knots, their count and spacing in seconds.
 */
export interface IHumanTrajectoryKnots {
  knots: number[];
  count: number;
  dt: number;
}

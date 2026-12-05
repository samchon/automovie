/**
 * Each arm's velocities and accelerations at each knot, per second.
 */
export interface IHumanArmTrajectoryKnotRates {
  /**
   * Each arm's velocity at each knot, coordinate units a second.
   */
  velocities: number[][][];
  /**
   * Each arm's acceleration at each knot, coordinate units a second².
   */
  accelerations: number[][][];
}

/**
 * One station's instants, action seconds.
 */
export interface ICrutchWalkTrajectoryStationClock {
  /**
   * The crutches lift.
   */
  lift: number;

  /**
   * The crutches plant.
   */
  plant: number;

  /**
   * The feet land.
   */
  land: number;
}

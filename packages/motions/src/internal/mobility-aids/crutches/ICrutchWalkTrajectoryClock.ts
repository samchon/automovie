import type { ICrutchWalkTrajectoryStationClock } from "./ICrutchWalkTrajectoryStationClock";

/**
 * The crutches' common clock: when the grip is settled and each station's
 * advance and swing.
 */
export interface ICrutchWalkTrajectoryClock {
  /**
   * The opening stance's seconds, a quarter of the first station's.
   */
  ready: number;

  /**
   * Each station's crutch advance window and its body swing's end, action
   * seconds.
   */
  stations: readonly ICrutchWalkTrajectoryStationClock[];
}

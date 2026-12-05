/**
 * A planned lift: its reader.
 */
export interface IPrepareSupportLiftTrajectoryTrajectory {
  /**
   * The lift at a share, metres, read from the prepared knots.
   */
  read(ratio: number): number;
}

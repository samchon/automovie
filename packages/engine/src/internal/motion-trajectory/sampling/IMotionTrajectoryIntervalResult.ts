/** Locate a read on the accepted step's normalized clock. */
export interface IMotionTrajectoryIntervalResult {
  /**
   * The index of the accepted step.
   */
  index: number;
  /**
   * The requested time inside that step, from 0 at its start to 1 at its end.
   */
  u: number;
}

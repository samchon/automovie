/**
 * A trajectory's transports retimed apart (`transports`).
 */
export interface IHumanArmTrajectoryTransports {
  /**
   * The largest ratio of a failing transport's least duration to its span;
   * infinite where TOPP-RA found no timing.
   */
  ratio: number;

  /**
   * Each arm's coordinates at each instant, every fitting failing transport
   * retimed.
   */
  x: number[][][];
}

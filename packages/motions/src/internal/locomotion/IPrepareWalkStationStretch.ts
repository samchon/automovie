/**
 * A stretch of a plan's way between two of its sampled seconds.
 */
export interface IPrepareWalkStationStretch {
  /**
   * Its first second.
   */
  start: number;

  /**
   * Its last.
   */
  end: number;

  /**
   * The length travelled at its first second, metres.
   */
  from: number;

  /**
   * The length travelled at its last.
   */
  to: number;

  /**
   * Its speed, metres per second.
   */
  rate: number;
}

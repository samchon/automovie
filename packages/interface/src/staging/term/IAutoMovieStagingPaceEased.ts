import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/**
 * One rise and one fall of the speed, from the state that is there to rest or to a
 * stated speed at the end.
 *
 * From rest to rest the speed at the share `u` of the time goes with
 * `u^m (1 - u)^n`. The smaller power is 2 and the other one puts the greatest speed
 * at `peak`. Speed and acceleration are then 0 at both ends. Without `peak` it is
 * the least change of acceleration: the share of the way is
 * `10 u^3 - 15 u^4 + 6 u^5`, and the greatest speed is 1.875 times the mean one.
 *
 * With a stated speed at the end it is the first part of a longer such movement,
 * which would come to rest behind the end. So it never swings back, and it is not
 * at rest where it meets something. A time that is too long for that is refused
 * with the longest one: `m + 1` times the way over the speed.
 *
 * A speed that is there at the begin runs out beside it over the same time.
 */
export interface IAutoMovieStagingPaceEased {
  /** The variant. */
  readonly type: "eased";

  /**
   * Share of the time at which it is fastest, between 0 and 1. Absent, one half.
   */
  readonly peak?: IAutoMovieStagingNumber;
}

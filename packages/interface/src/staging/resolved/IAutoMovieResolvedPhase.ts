import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";

/**
 * A span of time in which the same relations hold.
 *
 * Every begin and end of a relation, of a body and of a flight cuts the time.
 */
export interface IAutoMovieResolvedPhase {
  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Number of the moment at which it starts. */
  readonly from: number;

  /** Number of the moment at which it ends. */
  readonly to: number;

  /** Numbers of the statements that are relations and hold in it. */
  readonly relations: Int32Array;
}

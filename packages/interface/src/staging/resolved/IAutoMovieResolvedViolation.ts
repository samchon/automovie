import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagingOpponent } from "../report/IAutoMovieStagingOpponent";
import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/** Something that a movement does not meet over one interval. */
export interface IAutoMovieResolvedViolation {
  /** What is not met: a statement or a limit of a rig. */
  readonly of: IAutoMovieStagingOpponent;

  /** Number of the statement, or -1 for a limit and for the shared clearance. */
  readonly statement: number;

  /** Numbers of the bodies concerned. */
  readonly bodies: Int32Array;

  /**
   * Seconds in which it is not met. A bound over the time between two samples
   * decides its ends, so nothing between samples is passed over.
   */
  readonly interval: IAutoMovieMotionInterval;

  /** The second at which most is missing. */
  readonly worst: number;

  /** What is missing there. */
  readonly remains: IAutoMovieQuantity;

  /** Statements and limits that are known to hold it back there. Absent, none is known. */
  readonly against?: readonly IAutoMovieStagingOpponent[];
}

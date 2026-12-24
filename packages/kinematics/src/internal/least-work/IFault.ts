import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuantity,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";

/** A time in which something that is asked does not hold. */
export interface IFault {
  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** The second at which most is missing among those that were read. */
  readonly worst: number;

  /** What is missing there, above a greatest value and negative below a least one. */
  readonly remains: IAutoMovieQuantity;

  /** The same as a count of tolerances, so that lengths and turns can be compared. */
  readonly weight: number;

  /** The same in each cell of time that it touches. */
  readonly cells: AutoMovieKinematicsBaseChecking.ICells;

  /** By how much every way through the same poses passes the limit. Absent where more time is no answer. */
  readonly certain?: number;
}

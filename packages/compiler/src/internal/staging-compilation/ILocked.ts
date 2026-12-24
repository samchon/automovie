import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A coordinate that a change keeps at one value for a time. */
export interface ILocked {
  /** Number of the statement. */
  readonly statement: number;

  /** Number of the body. */
  readonly body: number;

  /** Number of the coordinate. */
  readonly coordinate: number;

  /** Seconds in which it is locked, inside the life of the body. */
  readonly interval: IAutoMovieMotionInterval;

  /** The value that it keeps, in its own unit. */
  readonly value: number;

  /** Its rate just before, per second, which stops at once. 0 for one that is locked already. */
  readonly rate: number;
}

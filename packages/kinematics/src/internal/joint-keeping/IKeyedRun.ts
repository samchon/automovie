import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Time over which the pace of one row of keys leads one coordinate. */
export interface IKeyedRun {
  /** Number of the statement with the keys. */
  readonly statement: number;

  /** From the first to the last of its keys without a stronger one between. */
  readonly interval: IAutoMovieMotionInterval;
}

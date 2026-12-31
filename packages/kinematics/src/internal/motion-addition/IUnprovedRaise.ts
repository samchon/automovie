import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A time over which a raised movement can miss what is asked by more than the tolerance. */
export interface IUnprovedRaise extends IAutoMovieMotionInterval {
  /** Number of the addition that is raised there, or -1 where none is asked. */
  readonly statement: number;

  /** The second that was read in it with the greatest miss. */
  readonly worst: number;

  /** That miss as a part of the tolerance. */
  readonly share: number;
}

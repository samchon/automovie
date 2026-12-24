import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A body whose common mass is asked for over some time. */
export interface IMassAsked {
  /** Number of the body. */
  readonly body: number;

  /** The seconds over which it is found. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * The last second that is finished now. What lies behind it only tells how the mass has to set off,
   * and a later step finds it again. Absent, all of it is finished.
   */
  readonly until?: number;

  /**
   * Whether the mass moves the root. Otherwise the way of the body is given and tips over, and
   * what is asked is the nearest movement that its contacts can bear.
   */
  readonly isLed: boolean;
}

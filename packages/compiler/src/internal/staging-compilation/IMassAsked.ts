import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A body whose common mass is asked for over some time. */
export interface IMassAsked {
  /** Number of the body. */
  readonly body: number;

  /** The seconds that are worked on now. */
  readonly interval: IAutoMovieMotionInterval;

  /**
   * Whether the mass moves the root. Otherwise the way of the body is given and tips over, and
   * what is asked is the nearest movement that its contacts can bear.
   */
  readonly isLed: boolean;
}

import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * A contact link's window on the film clock, with its declaration order.
 */
export interface IHumanGroupContactWindow extends IAutoMovieMotionInterval {
  /** The link's place in declaration order. */
  index: number;
}

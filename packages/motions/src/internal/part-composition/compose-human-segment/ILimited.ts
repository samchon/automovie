import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * A body from an action second on.
 */
export interface ILimited {
  /** The action second. */
  time: number;

  /** The body. */
  body: IAutoMovieMotionHumanBody;
}

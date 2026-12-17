import type { IAutoMovieMotionWarp } from "@automovie/interface";

/** The seconds a warp opens and lands at, and the axes it moves. */
export interface IWarpWindow {
  /** The second the warp begins to move the path. */
  start: number;

  /** The second the path meets its target. */
  land: number;

  /** The weights of the axes; every axis whole when absent. */
  mask: IAutoMovieMotionWarp.IMask | undefined;
}

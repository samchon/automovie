import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The turn that would bring the aimed axis onto the target's direction: its
 * world axis and its angle, degrees.
 */
export interface ITurn {
  axis: IAutoMovieVector3;
  degrees: number;
}

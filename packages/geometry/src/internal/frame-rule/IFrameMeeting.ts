import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a line meets the first of several surfaces, in world axes. */
export interface IFrameMeeting {
  /** Number of the surface. */
  readonly surface: number;

  /** Metres along the line. */
  readonly distance: number;

  /** The outward unit normal. */
  readonly normal: IAutoMovieVector3;

  /** The change of the normal for a movement over the surface. */
  readonly turn: (along: IAutoMovieVector3) => IAutoMovieVector3;
}

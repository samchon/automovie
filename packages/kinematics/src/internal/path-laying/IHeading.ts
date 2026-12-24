import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a frame on a way goes at one place. */
export interface IHeading {
  readonly place: IAutoMovieVector3;

  /** First derivative of the place. */
  readonly speed: IAutoMovieVector3;

  /** Second derivative of the place. */
  readonly bend: IAutoMovieVector3;

  /** Unit direction in which the frame faces, against the way where it goes backward. */
  readonly ahead: IAutoMovieVector3;

  /** Its change over the parameter, or `null` where the way rests. */
  readonly change: IAutoMovieVector3 | null;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a frame on a way goes at one place. */
export interface IHeading {
  /** Unit direction in which the frame faces, against the way where it goes backward. */
  readonly ahead: IAutoMovieVector3;

  /** Its change over the parameter. */
  readonly change: IAutoMovieVector3;

  /**
   * How many derivatives of the speed, from the speed itself on, are 0 there. Where the way rests it
   * leaves along the first one that is not.
   */
  readonly rests: 0 | 1 | 2;
}

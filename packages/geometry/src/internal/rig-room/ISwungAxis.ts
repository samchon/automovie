import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a swing turns the twist axis of its ball. */
export interface ISwungAxis {
  /** The turned axis, a unit direction in the frame of the joint. */
  readonly direction: IAutoMovieVector3;

  /** Its change for one radian of the first value of the swing. */
  readonly byX: IAutoMovieVector3;

  /** Its change for one radian of the second value. */
  readonly byY: IAutoMovieVector3;
}

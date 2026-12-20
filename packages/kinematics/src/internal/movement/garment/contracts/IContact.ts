import type { IAutoMovieVector3 } from "@automovie/interface";

/** Measured hand contacts in the current world frame, in metres. */
export interface IContact {
  readonly grip: IAutoMovieVector3;
  readonly brace: IAutoMovieVector3;
}

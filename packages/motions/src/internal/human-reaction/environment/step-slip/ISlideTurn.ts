import type { IAutoMovieVector3 } from "@automovie/interface";

/** The elapsed second and displacement at zero uphill speed. */
export interface ISlideTurn {
  time: number;
  delta: IAutoMovieVector3;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** A vector and its first two time derivatives in world axes. */
export interface IRotorcraftArcAxis {
  value: IAutoMovieVector3;
  rate: IAutoMovieVector3;
  acceleration: IAutoMovieVector3;
}

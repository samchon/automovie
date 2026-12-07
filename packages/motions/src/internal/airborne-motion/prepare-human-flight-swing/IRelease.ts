import type { IAutoMovieVector3 } from "@automovie/interface";

/** The chosen release of a swing: second, flight time, miss and launch state. */
export interface IRelease {
  time: number;
  duration: number;
  miss: number;
  position: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
}

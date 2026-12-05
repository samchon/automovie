import type { IAutoMovieVector3 } from "@automovie/interface";

/** A falling body's position and velocity. */
export interface IState {
  position: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
}

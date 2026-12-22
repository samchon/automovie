import type { IAutoMovieVector3 } from "@automovie/interface";

/** A place and its velocity, metres and metres per second. */
export interface IMassState {
  position: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
}

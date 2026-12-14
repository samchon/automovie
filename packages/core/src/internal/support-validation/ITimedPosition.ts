import { IAutoMovieVector3 } from "@automovie/interface";

/** A world position at one time in seconds. */
export interface ITimedPosition {
  time: number;
  position: IAutoMovieVector3;
}

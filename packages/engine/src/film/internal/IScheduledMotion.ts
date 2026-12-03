import { IAutoMovieMotion } from "@automovie/interface";

/** A motion and the shot-local second it starts. */
export interface IScheduledMotion {
  start: number;
  motion: IAutoMovieMotion;
}

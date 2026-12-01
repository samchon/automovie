import { IAutoMovieMotion } from "@automovie/interface";

/** A motion and the shot-local second it starts. */
export interface ICompilePerformanceItem {
  start: number;
  motion: IAutoMovieMotion;
}

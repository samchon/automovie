import type { IAutoMovieMotionInterval, IAutoMovieVector3 } from "@automovie/interface";

export interface ITracePath extends IAutoMovieMotionInterval {
  readonly touch?: IAutoMovieMotionInterval;
  at(second: number): IAutoMovieVector3;
}

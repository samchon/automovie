import type { IAutoMovieMotionInterval } from "@automovie/interface";

export interface IDriveTrack {
  readonly min: number;
  readonly max: number;
  at(second: number): number;
  speed(interval: IAutoMovieMotionInterval): number;
}

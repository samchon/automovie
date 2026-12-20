import type { IAutoMovieMotionInterval } from "@automovie/interface";

export interface IDriveTrack {
  readonly min: number;
  readonly max: number;
  at(second: number): number;
  sample(second: number): { value: number; left: number; right: number };
  speed(interval: IAutoMovieMotionInterval): number;
}

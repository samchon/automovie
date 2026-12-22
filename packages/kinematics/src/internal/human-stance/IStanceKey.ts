import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IStanceKey {
  readonly second: number;
  readonly position: IAutoMovieVector3;
  readonly yaw: number;
  readonly x: readonly number[];
}

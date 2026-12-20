import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IWrapPlane {
  readonly x: number;
  readonly z: number;
  readonly normal: IAutoMovieVector3;
  readonly height: number;
}

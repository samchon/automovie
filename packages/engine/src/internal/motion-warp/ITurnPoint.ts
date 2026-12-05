import type { IAutoMovieVector3 } from "@automovie/interface";

export interface ITurnPoint {
  (point: IAutoMovieVector3, yaw: number): IAutoMovieVector3;
}

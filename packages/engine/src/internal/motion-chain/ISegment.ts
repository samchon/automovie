import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";

export interface ISegment {
  local: IAutoMovieVector3;
  length: number;
  offset: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3;
}

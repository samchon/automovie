import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IPolylineSegment {
  start: number;
  span: number;
  read: (u: number) => IAutoMovieVector3;
}

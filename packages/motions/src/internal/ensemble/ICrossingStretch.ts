import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One straight stretch of a part's way between two corners.
 */
export interface ICrossingStretch {
  start: number;
  span: number;
  from: IAutoMovieVector3;
  dx: number;
  dz: number;
}

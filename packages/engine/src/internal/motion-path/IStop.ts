import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A place along the route, for the nearest read.
 */
export interface IStop {
  distance: number;
  point: IAutoMovieVector3;
}

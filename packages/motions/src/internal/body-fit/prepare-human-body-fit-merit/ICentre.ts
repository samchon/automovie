import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The centre goal's point and the directions it is read along.
 */
export interface ICentre {
  point: IAutoMovieVector3;
  axes: readonly IAutoMovieVector3[];
}

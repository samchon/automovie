import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A directional upper bound on the hip placement sphere.
 */
export interface ICap {
  normal: IAutoMovieVector3;
  limit: number;
}

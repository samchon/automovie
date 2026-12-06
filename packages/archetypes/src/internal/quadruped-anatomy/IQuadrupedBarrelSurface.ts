import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a ray leaves the barrel, from `surface`. */
export interface IQuadrupedBarrelSurface {
  /** The distance from the axis along the ray, metres. */
  reach: number;

  /** The unit outward normal there. */
  normal: IAutoMovieVector3;
}

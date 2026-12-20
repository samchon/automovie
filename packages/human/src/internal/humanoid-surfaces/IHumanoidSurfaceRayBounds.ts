import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IHumanoidSurfaceRayBounds {
  /** The least corner. */
  min: IAutoMovieVector3;

  /** The greatest corner. */
  max: IAutoMovieVector3;
}

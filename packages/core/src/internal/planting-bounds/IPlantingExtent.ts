import type { IAutoMovieVector3 } from "@automovie/interface";

/** One point a canopy envelope encloses, with its axis-aligned support. */
export interface IPlantingExtent {
  /** The enclosed point. */
  point: IAutoMovieVector3;

  /** The non-negative half extent around the point on each world axis. */
  support: IAutoMovieVector3;
}

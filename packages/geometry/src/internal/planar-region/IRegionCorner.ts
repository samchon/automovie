import type { IAutoMovieVector2 } from "@automovie/interface";

/** A corner of a region with its place among all corners of the input. */
export interface IRegionCorner extends IAutoMovieVector2 {
  /** Index in the outer ring followed by the holes. */
  source: number;
}

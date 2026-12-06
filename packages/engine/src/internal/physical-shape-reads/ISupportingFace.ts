import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A box's face normal and its half extent along it.
 */
export interface ISupportingFace {
  axis: IAutoMovieVector3;
  extent: number;
}

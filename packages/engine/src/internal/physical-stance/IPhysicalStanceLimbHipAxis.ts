import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One hip axis, in its frame or the world, with its caps in N m.
 *
 * The forward cap, the reverse cap and the lesser of them.
 */
export interface IPhysicalStanceLimbHipAxis {
  axis: IAutoMovieVector3;
  maximum: number;
  reverse: number;
  held: number;
}

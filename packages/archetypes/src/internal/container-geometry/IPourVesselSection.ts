import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One wall outline at each side of the ceramic thickness.
 */
export interface IPourVesselSection {
  inner: IAutoMovieVector3[];
  outer: IAutoMovieVector3[];
}

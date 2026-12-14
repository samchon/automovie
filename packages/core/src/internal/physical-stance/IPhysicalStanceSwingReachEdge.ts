import type { IAutoMovieVector3 } from "@automovie/interface";

/** One edge and its outward unit normal. */
export interface IPhysicalStanceSwingReachEdge {
  a: IAutoMovieVector3;
  nx: number;
  nz: number;
}

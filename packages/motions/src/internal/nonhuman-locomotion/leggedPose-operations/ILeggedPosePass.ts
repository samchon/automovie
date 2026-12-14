import type { IAutoMovieVector3 } from "@automovie/interface";

/** Planar displacement between long-step plants, in world metres. */
export interface ILeggedPosePass {
  a: IAutoMovieVector3;
  dx: number;
  dz: number;
}

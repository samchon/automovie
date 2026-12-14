import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IPhysicalBalanceFloorEdge {
  a: IAutoMovieVector3;
  dx: number;
  dz: number;
  denominator: number;
}

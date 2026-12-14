import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A half-space restated with a unit normal, so its offset is a distance.
 */
export interface IUnitPlane {
  normal: IAutoMovieVector3;
  offset: number;
}

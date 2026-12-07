import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Two points blended between two knots.
 */
export interface IBlend {
  (a: IAutoMovieVector3, b: IAutoMovieVector3, t: number): IAutoMovieVector3;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A world point with its coordinates on the drawing grid, for ordering.
 */
export interface IWelded {
  point: IAutoMovieVector3;
  key: string;
  x: number;
  y: number;
  z: number;
}

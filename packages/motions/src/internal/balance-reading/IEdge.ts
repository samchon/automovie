import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An edge of the hull that the direction crosses: its first corner, its run
 * and the determinant of the direction with it.
 */
export interface IEdge {
  a: IAutoMovieVector3;
  ex: number;
  ez: number;
  denominator: number;
}

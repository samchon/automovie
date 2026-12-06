import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The active prop surface's live frame relative to its touchdown.
 */
export interface IMaterial {
  point(t: number, point: IAutoMovieVector3): IAutoMovieVector3;
  turn(t: number): number;
}

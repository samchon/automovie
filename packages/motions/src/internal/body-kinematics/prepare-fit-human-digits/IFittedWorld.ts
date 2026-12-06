import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A digit goal's point and facing in the world.
 */
export interface IFittedWorld {
  point: IAutoMovieVector3;
  normal?: IAutoMovieVector3;
}

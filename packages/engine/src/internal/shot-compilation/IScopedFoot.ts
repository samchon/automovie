import { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One measured foot above the ground available to its window.
 */
export interface IScopedFoot {
  time: number;
  position: IAutoMovieVector3;
  height: number;
}

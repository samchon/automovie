import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction from the resting point, on the borne body and on the bearer.
 */
export interface IDirection {
  mine: IAutoMovieVector3;
  theirs: IAutoMovieVector3;
}

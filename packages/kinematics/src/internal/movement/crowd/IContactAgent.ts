import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One agent's fixed steering data and its position at the current knot.
 */
export interface IContactAgent {
  index: number;
  offset: number;
  radius: number;
  destination: IAutoMovieVector3;
  x: number;
  z: number;
}

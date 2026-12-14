import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The velocity change of one body's anchor point and its rotation.
 */
export interface IXpbdLoopMotorsChange {
  linear: IAutoMovieVector3;
  angular: IAutoMovieVector3;
}

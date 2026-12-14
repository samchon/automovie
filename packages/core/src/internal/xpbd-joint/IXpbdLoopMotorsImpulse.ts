import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A block solution's impulses on the child: the attachment's at its anchor
 * and the motors' summed angular one.
 */
export interface IXpbdLoopMotorsImpulse {
  point: IAutoMovieVector3;
  angular: IAutoMovieVector3;
}

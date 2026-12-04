import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IRange } from "../QuadrupedLimb";
import { type IJoint } from "../QuadrupedScapula";

/**
 * One hind's hip and the root constraint it must meet.
 */
export interface IHip {
  /*
   * The lumbosacral joint and this hip at rest.
   */
  joint: IJoint;

  /*
   * The hind's ankle goal.
   */
  goal: IAutoMovieVector3;

  /*
   * The hind's radial reach.
   */
  reach: IRange;
}

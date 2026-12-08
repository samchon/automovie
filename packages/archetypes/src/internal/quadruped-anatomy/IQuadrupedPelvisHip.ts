import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";
import type { IQuadrupedScapulaJoint } from "./IQuadrupedScapulaJoint";

/**
 * One hind's hip and the root constraint it must meet.
 */
export interface IQuadrupedPelvisHip {
  /**
   * The lumbosacral joint and this hip at rest.
   */
  joint: IQuadrupedScapulaJoint;

  /**
   * The hind's ankle goal.
   */
  goal: IAutoMovieVector3;

  /**
   * The hind's radial reach.
   */
  reach: IQuadrupedLimbRange;
}

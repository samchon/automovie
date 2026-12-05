import type { IAutoMovieJointPose } from "@automovie/interface";

import type { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";

/**
 * Internal joint-only and paired modes share one candidate search.
 */
export interface ISolution {
  /**
   * Selected actual clamped mid articulation.
   */
  joint: IAutoMovieJointPose;

  /**
   * Retained only in paired mode, after at least the start was scored.
   */
  projection: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
}

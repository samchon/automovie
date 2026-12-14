import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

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

  /**
   * Composed bone-local rotation of `joint` from `composeLower`, retained to
   * avoid recomposing the winning mid articulation at the caller.
   */
  lowerQuaternion?: IAutoMovieQuaternion;
}

import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieEngineMotionDistalTwist } from "../../motion/AutoMovieEngineMotionDistalTwist";

/**
 * The mid joint, and in paired mode its completed effector projection.
 */
export interface ISolution {
  joint: IAutoMovieJointPose;
  projection: AutoMovieEngineMotionDistalTwist.IProjection | undefined;
}

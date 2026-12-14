import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieCoreMotionDistalTwist } from "../../motion/AutoMovieCoreMotionDistalTwist";

/**
 * The mid joint, and in paired mode its completed effector projection.
 */
export interface ISolution {
  joint: IAutoMovieJointPose;
  projection: AutoMovieCoreMotionDistalTwist.IProjection | undefined;
}

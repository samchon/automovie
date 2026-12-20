import type { IAutoMovieJointPose } from "@automovie/interface";

import { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";

/**
 * The mid joint, and in paired mode its completed effector projection.
 */
export interface ISolution {
  joint: IAutoMovieJointPose;
  projection: AutoMovieGeometryMotionDistalTwist.IProjection | undefined;
}

import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../../motion/evaluation/AutoMovieCoreMotionKinematics";

/**
 * Hand an oriented effector's rotation and position to a capture.
 */
export interface ICaptured {
  (
    capture: AutoMovieCoreMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void;
}

import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";

/**
 * Hand an oriented effector's rotation and position to a capture.
 */
export interface ICaptured {
  (
    capture: AutoMovieEngineMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void;
}

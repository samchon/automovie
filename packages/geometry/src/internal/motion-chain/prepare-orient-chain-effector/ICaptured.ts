import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../../motion/chain/AutoMovieGeometryMotionKinematics";

/**
 * Hand an oriented effector's rotation and position to a capture.
 */
export interface ICaptured {
  (
    capture: AutoMovieGeometryMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void;
}

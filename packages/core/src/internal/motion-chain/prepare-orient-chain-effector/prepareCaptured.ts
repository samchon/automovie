import type { AutoMovieGeometryKinematicsJointRotation } from "@automovie/geometry";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../../motion/evaluation/AutoMovieCoreMotionKinematics";
import type { ICaptured } from "./ICaptured";

/** Hand an oriented effector's rotation and position to a capture. */
export function prepareCaptured(
  prepared: IAutoMoviePreparedChainPlant,
  compose: AutoMovieGeometryKinematicsJointRotation.IComposer,
): ICaptured {
  return (
    capture: AutoMovieCoreMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void =>
    capture(
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(
          lower.worldRotation,
          prepared.effectorBaseRotation,
        ),
        compose(effector),
      ),
      () =>
        AutoMovieGeometryVector3.add(
          lower.worldPosition,
          AutoMovieGeometryQuaternion.rotateVector(
            lower.worldRotation,
            prepared.effectorOffset,
          ),
        ),
    );
}

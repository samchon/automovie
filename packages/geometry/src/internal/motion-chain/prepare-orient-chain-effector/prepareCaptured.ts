import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import type { AutoMovieGeometryKinematicsJointRotation } from "../../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryMotionKinematics } from "../../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { ICaptured } from "./ICaptured";

/** Hand an oriented effector's rotation and position to a capture. */
export function prepareCaptured(
  prepared: IAutoMoviePreparedChainPlant,
  compose: AutoMovieGeometryKinematicsJointRotation.IComposer,
): ICaptured {
  return (
    capture: AutoMovieGeometryMotionKinematics.IChainEffectorReading,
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

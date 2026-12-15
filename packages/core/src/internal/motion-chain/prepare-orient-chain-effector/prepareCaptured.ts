import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import type { AutoMovieCoreKinematicsJointRotation } from "../../../kinematics/joint/AutoMovieCoreKinematicsJointRotation";
import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionKinematics } from "../../../motion/evaluation/AutoMovieCoreMotionKinematics";
import type { ICaptured } from "./ICaptured";

/** Hand an oriented effector's rotation and position to a capture. */
export function prepareCaptured(
  prepared: IAutoMoviePreparedChainPlant,
  compose: AutoMovieCoreKinematicsJointRotation.IComposer,
): ICaptured {
  return (
    capture: AutoMovieCoreMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void =>
    capture(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(
          lower.worldRotation,
          prepared.effectorBaseRotation,
        ),
        compose(effector),
      ),
      () =>
        AutoMovieCoreVector3.add(
          lower.worldPosition,
          AutoMovieCoreQuaternion.rotateVector(
            lower.worldRotation,
            prepared.effectorOffset,
          ),
        ),
    );
}

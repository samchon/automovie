import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsJointRotation } from "../../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionKinematics } from "../../../motion/AutoMovieEngineMotionKinematics";
import type { ICaptured } from "./ICaptured";

/** Hand an oriented effector's rotation and position to a capture. */
export function prepareCaptured(
  prepared: IAutoMoviePreparedChainPlant,
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
): ICaptured {
  return (
    capture: AutoMovieEngineMotionKinematics.IChainEffectorReading,
    lower: IAutoMovieChainBone,
    effector: IAutoMovieJointPose,
  ): void =>
    capture(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          lower.worldRotation,
          prepared.effectorBaseRotation,
        ),
        compose(effector),
      ),
      () =>
        AutoMovieEngineVector3.add(
          lower.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            lower.worldRotation,
            prepared.effectorOffset,
          ),
        ),
    );
}

import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieGeometryKinematicsJointRotation } from "../../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import type { IResolvePreparedChainLowerSource } from "./IResolvePreparedChainLowerSource";
import { prepareComposer } from "./prepareComposer";
import { prepareFromRotations } from "./prepareFromRotations";

/**
 * A reader of only a prepared chain's mid frame after its two supplied
 * articulations. Parent and intermediate bones must remain as they were during
 * preparation. An optional matching rig shares the basis admission; both
 * current joint articulations are still converted in their original order on
 * every read.
 */
export function prepareResolvePreparedChainLower(
  source: IResolvePreparedChainLowerSource,
): (
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
) => IAutoMovieChainBone {
  const fromRotations: (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ) => IAutoMovieChainBone = prepareFromRotations(source.prepared);
  const composeUpper: AutoMovieGeometryKinematicsJointRotation.IComposer =
    prepareComposer(source, source.prepared.chain.upper);
  const composeLower: AutoMovieGeometryKinematicsJointRotation.IComposer =
    prepareComposer(source, source.prepared.chain.lower);
  return (
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieChainBone =>
    fromRotations(composeUpper(upper), composeLower(lower));
}

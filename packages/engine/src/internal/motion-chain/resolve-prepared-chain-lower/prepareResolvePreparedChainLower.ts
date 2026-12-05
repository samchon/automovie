import type { IAutoMovieJointPose, IAutoMovieChainBone, IAutoMovieQuaternion } from "@automovie/interface";
import type { AutoMovieEngineKinematicsJointRotation } from "../../../kinematics/AutoMovieEngineKinematicsJointRotation";

import type { IResolvePreparedChainLowerSource } from "./IResolvePreparedChainLowerSource";
import { prepareFromRotations } from "./prepareFromRotations";
import { prepareComposer } from "./prepareComposer";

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
  ) => IAutoMovieChainBone = prepareFromRotations(
    source.prepared,
  );
  const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
    prepareComposer(
      source,
      source.prepared.chain.upper,
    );
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
    prepareComposer(
      source,
      source.prepared.chain.lower,
    );
  return (
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieChainBone =>
    fromRotations(composeUpper(upper), composeLower(lower));
}

import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";

/**
 * A reader of a query's selected joint, paired with its composition only when the caller
 * asked for it; an already composed quaternion is reused, any other is
 * composed here.
 */
export function preparePairJointProjection(
  compose: IJointComposer,
): (
  joint: IAutoMovieJointPose,
  requested: boolean,
  quaternion?: IAutoMovieQuaternion,
) => IJointProjectionEvaluation {
  return (
    joint: IAutoMovieJointPose,
    requested: boolean,
    quaternion?: IAutoMovieQuaternion,
  ): IJointProjectionEvaluation =>
    requested ? { joint, quaternion: quaternion ?? compose(joint) } : joint;
}

type IJointComposer = AutoMovieGeometryKinematicsOperations.IJointComposer;

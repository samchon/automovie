import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";

/*
 * A query's selected joint, paired with its composition only when the caller
 * asked for it; an already composed quaternion is reused, any other is
 * composed here.
 */
export function pairJointProjection(
  basis: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
  joint: IAutoMovieJointPose,
  requested: boolean,
  quaternion?: IAutoMovieQuaternion,
): IJointProjectionEvaluation {
  return requested
    ? {
        joint,
        quaternion:
          quaternion ??
          AutoMovieEngineKinematicsJointRotation.jointToQuaternionOnBasis(
            joint,
            basis,
            frame,
          ),
      }
    : joint;
}

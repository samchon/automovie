import type {
  IAutoMovieJointAxes,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { IJointRotationScore } from "./IJointRotationScore";
import { prepareScoreDecomposedJointRotation } from "./prepareScoreDecomposedJointRotation";

/**
 * Prepare the reading of any quaternion on one admitted basis, frame and
 * domain.
 */
export function prepareDecomposeJointRotationOnBasis(
  basis: IAutoMovieJointAxes,
  frame?: IAutoMovieRestFrame,
  domain?: IAutoMovieJointRotationDomain,
): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  const extract: (q: IAutoMovieQuaternion) => IJointRotationScore =
    prepareScoreDecomposedJointRotation(basis, frame, domain);
  return (q: IAutoMovieQuaternion): IAutoMovieResolvedJointAngles =>
    extract(q).angles;
}

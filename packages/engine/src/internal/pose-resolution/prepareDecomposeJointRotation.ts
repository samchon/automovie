import type { IAutoMovieJointAxes, IAutoMovieJointRotationDomain, IAutoMovieQuaternion, IAutoMovieResolvedJointAngles, IAutoMovieRestFrame } from "@automovie/interface";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { prepareDecomposeJointRotationOnBasis } from "../kinematics/joint-rotation/prepareDecomposeJointRotationOnBasis";

export function prepareDecomposeJointRotation(
  axes: IAutoMovieJointAxes = DEFAULT_JOINT_AXES,
  frame?: IAutoMovieRestFrame,
  domain?: IAutoMovieJointRotationDomain,
): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  // The extraction lives in the joint rotation's own preparation, which a
  // solver calls directly on a basis it normalized once; this entry admits the
  // basis.
  return prepareDecomposeJointRotationOnBasis(
    normalizeClinicalJointAxes(
      axes,
      "decomposeJointRotation axes",
    ),
    frame,
    domain,
  );
}

import type { IAutoMovieJointAxes, IAutoMovieRestFrame } from "@automovie/interface";

import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { normalizeClinicalJointAxes } from "../kinematics/joint-axes/normalizeClinicalJointAxes";
import { prepareJointToQuaternionOnBasis } from "../kinematics/joint-rotation/prepareJointToQuaternionOnBasis";

export function prepareJointToQuaternion(
  axes: IAutoMovieJointAxes = DEFAULT_JOINT_AXES,
  frame?: IAutoMovieRestFrame,
): IJointComposer {
  return prepareJointToQuaternionOnBasis(
    normalizeClinicalJointAxes(
      axes,
      "jointToQuaternion axes",
    ),
    frame,
  );
}

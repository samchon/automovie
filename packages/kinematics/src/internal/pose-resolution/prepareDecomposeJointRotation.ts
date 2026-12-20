import { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;
const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
const prepareDecomposeJointRotationOnBasis = AutoMovieGeometryKinematicsOperations.prepareDecomposeJointRotationOnBasis;

export function prepareDecomposeJointRotation(
  axes: IAutoMovieJointAxes = DEFAULT_JOINT_AXES,
  frame?: IAutoMovieRestFrame,
  domain?: IAutoMovieJointRotationDomain,
): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  // The extraction lives in the joint rotation's own preparation, which a
  // solver calls directly on a basis it normalized once; this entry admits the
  // basis.
  return prepareDecomposeJointRotationOnBasis(
    normalizeClinicalJointAxes(axes, "decomposeJointRotation axes"),
    frame,
    domain,
  );
}

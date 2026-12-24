import type { IAutoMovieJointAxes } from "@automovie/interface";

import { AutoMovieGeometryDefaultJointAxes } from "../../kinematics/joint/AutoMovieGeometryDefaultJointAxes";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";

const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;

/**
 * A joint's clinical basis as `decomposeJointRotationOnBasis` reads it: the
 * given axes, or the default ones, admitted and normalized exactly as
 * `decomposeJointRotation` would for each call, done here once per fit.
 * Parameter axes: The bone's clinical axes; omitted, the default basis.
 * Returns: The orthonormal basis.
 */
export function basisOf(
  axes: IAutoMovieJointAxes | undefined,
): IAutoMovieJointAxes {
  return normalizeClinicalJointAxes(
    axes ?? AutoMovieGeometryDefaultJointAxes,
    "decomposeJointRotation axes",
  );
}

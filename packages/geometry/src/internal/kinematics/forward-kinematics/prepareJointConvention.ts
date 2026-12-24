import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations } from "../../../operations/AutoMovieGeometryKinematicsOperations";

const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
/** Normalize the clinical axis basis once per convention. */
export function prepareJointConvention(
  axes: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
): IPreparedJointConvention {
  return {
    axes,
    basis: normalizeClinicalJointAxes(axes, "jointToQuaternion axes"),
    frame,
  };
}

type IPreparedJointConvention = AutoMovieGeometryKinematicsOperations.IPreparedJointConvention;

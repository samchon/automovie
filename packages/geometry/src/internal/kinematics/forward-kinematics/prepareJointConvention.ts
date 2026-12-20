import { AutoMovieGeometryKinematicsOperations } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import type {
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
} from "@automovie/interface";

const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
type IPreparedJointConvention = AutoMovieGeometryKinematicsOperations.IPreparedJointConvention;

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

import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross, subtract } from "../vectors/vector3";
import {
  inverse as inverseQuaternion,
  multiply,
  rotateVector,
} from "../rotation/quaternion";

/*
 * Parent-relative spatial derivatives include transport by the parent's actual
 * angular velocity.
 */
export function relative(
  child: IAutoMovieSamplePhysicalTarget.IResult,
  parent?: IAutoMovieSamplePhysicalTarget.IResult,
): IAutoMovieSamplePhysicalTarget.IResult {
  if (!parent) return child;
  const inverse: IAutoMovieRigidTransform["rotation"] =
    inverseQuaternion(parent.pose.rotation);
  const displacement: IAutoMovieVector3 = subtract(
    child.pose.position,
    parent.pose.position,
  );
  return {
    pose: {
      position: rotateVector(inverse, displacement),
      rotation: multiply(
        inverse,
        child.pose.rotation,
      ),
    },
    velocity: rotateVector(
      inverse,
      subtract(
        subtract(child.velocity, parent.velocity),
        cross(parent.angularVelocity, displacement),
      ),
    ),
    angularVelocity: rotateVector(
      inverse,
      subtract(
        child.angularVelocity,
        parent.angularVelocity,
      ),
    ),
  };
}

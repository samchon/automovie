import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";

export function preparePhysicalSupportPoint(
  localPoint?: IAutoMovieVector3,
): (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 {
  /*
   * Resolve an authored support point from its owning bone, including rigs
   * without a separate foot bone.
   */
  return localPoint
    ? (pose: IAutoMovieRigidTransform): IAutoMovieVector3 =>
        add(
          pose.position,
          rotateVector(pose.rotation, localPoint),
        )
    : (pose: IAutoMovieRigidTransform): IAutoMovieVector3 => ({
        ...pose.position,
      });
}

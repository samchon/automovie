import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { multiply as multiplyQuaternion } from "../../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../../vectors/vector3/add";
import type { IPhysicalShapeFrame } from "./IPhysicalShapeFrame";

/**
 * Prepare a shape's world frame from its parent pose.
 *
 * The pose is composed with the shape's own transform; the rotation product
 * is not renormalized.
 */
export function preparePhysicalShapeFrame(
  shape: Pick<IAutoMoviePhysicalShape, "transform">,
): (pose: IAutoMovieRigidTransform) => IPhysicalShapeFrame {
  const own: IAutoMovieRigidTransform = shape.transform;
  return (pose) => ({
    centre: addVector3(
      pose.position,
      rotateVectorQuaternion(pose.rotation, own.position),
    ),
    rotation: multiplyQuaternion(pose.rotation, own.rotation),
  });
}

import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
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
    centre: AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, own.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(pose.rotation, own.rotation),
  });
}

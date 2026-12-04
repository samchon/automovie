import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { IPhysicalShapeFrame } from "./IPhysicalShapeFrame";

/*
 * A shape's world frame: its parent pose composed with its own transform, the
 * rotation product kept as it is.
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

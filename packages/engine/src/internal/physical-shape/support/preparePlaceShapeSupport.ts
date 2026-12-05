import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { IPlacedPhysicalShapeSupport } from "./IPlacedPhysicalShapeSupport";
import { placePhysicalShapeSupportFrame } from "./placePhysicalShapeSupportFrame";

/**
 * Prepare the placing of a convex collider for its support readings.
 *
 * Godot's `MinkowskiDiff` fixes both transforms before reading GJK/EPA
 * support, and Jolt's `GetSupportFunction` likewise binds one collider.
 */
export function preparePlaceShapeSupport(
  shape: Pick<IAutoMoviePhysicalShape, "transform">,
): (pose: IAutoMovieRigidTransform) => IPlacedPhysicalShapeSupport {
  const own: IAutoMovieRigidTransform = shape.transform;
  return (pose) => {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      pose.rotation,
      own.rotation,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, own.position),
    );
    return placePhysicalShapeSupportFrame(rotation, centre);
  };
}

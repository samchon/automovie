import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlacedPhysicalShapeSupport } from "./IPlacedPhysicalShapeSupport";
import { placePhysicalShapeSupportFrame } from "./placePhysicalShapeSupportFrame";
import { add as addVector3 } from "../../vectors/vector3/add";
import { multiply as multiplyQuaternion } from "../../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../../rotation/quaternion/rotateVector";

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
    const rotation: IAutoMovieQuaternion = multiplyQuaternion(
      pose.rotation,
      own.rotation,
    );
    const centre: IAutoMovieVector3 = addVector3(
      pose.position,
      rotateVectorQuaternion(pose.rotation, own.position),
    );
    return placePhysicalShapeSupportFrame(rotation, centre);
  };
}

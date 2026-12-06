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
  const ownRot: IAutoMovieQuaternion = own.rotation;
  const ownPos: IAutoMovieVector3 = own.position;
  const identityRotation: boolean =
    ownRot.x === 0 && ownRot.y === 0 && ownRot.z === 0 && ownRot.w === 1;
  const zeroPosition: boolean =
    ownPos.x === 0 && ownPos.y === 0 && ownPos.z === 0;
  if (identityRotation && zeroPosition)
    return (pose) =>
      placePhysicalShapeSupportFrame(pose.rotation, pose.position);
  return (pose) => {
    const rotation: IAutoMovieQuaternion = identityRotation
      ? pose.rotation
      : multiplyQuaternion(pose.rotation, ownRot);
    const centre: IAutoMovieVector3 = zeroPosition
      ? pose.position
      : addVector3(
          pose.position,
          rotateVectorQuaternion(pose.rotation, ownPos),
        );
    return placePhysicalShapeSupportFrame(rotation, centre);
  };
}

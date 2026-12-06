import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalShapeBoundsFromFrame } from "./preparePhysicalShapeBoundsFromFrame";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";

/** Compose the parent and local frames before reading world-axis bounds. */
export function preparePhysicalShapeBounds(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult {
  const own: IAutoMovieRigidTransform = shape.transform;
  const fromFrame: ReturnType<typeof preparePhysicalShapeBoundsFromFrame> =
    preparePhysicalShapeBoundsFromFrame(shape);
  return (pose) => {
    // Read the parent position before rotation, as the original add operands do.
    const origin: IAutoMovieVector3 = pose.position;
    const center: IAutoMovieVector3 = rotateVectorQuaternion(
      pose.rotation,
      own.position,
    );
    center.x = origin.x + center.x;
    center.y = origin.y + center.y;
    center.z = origin.z + center.z;
    return fromFrame(
      center,
      multiplyQuaternion(pose.rotation, own.rotation),
    );
  };
}

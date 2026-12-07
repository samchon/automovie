import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVectorY as rotateVectorYQuaternion } from "../rotation/quaternion/rotateVectorY";
import { prepareLowestFromShapeFrame } from "./prepareLowestFromShapeFrame";

/**
 * Apply the shape's local frame and read its minimum Y using the parent's
 * world Y and unit rotation.
 */
export function preparePhysicalShapeBoundsLowestFromParent(
  shape: IAutoMoviePhysicalShape,
): (
  parentY: number,
  parentRotation: IAutoMovieRigidTransform["rotation"],
) => number {
  const own: IAutoMovieRigidTransform = shape.transform;
  if (shape.kind === "sphere") {
    const { radius } = shape;
    return (parentY, parentRotation) =>
      parentY +
      rotateVectorYQuaternion(parentRotation, own.position) -
      radius;
  }
  const lowest: ReturnType<typeof prepareLowestFromShapeFrame> =
    prepareLowestFromShapeFrame(shape);
  return (parentY, parentRotation) =>
    lowest(
      parentY +
        rotateVectorYQuaternion(parentRotation, own.position),
      multiplyQuaternion(parentRotation, own.rotation),
    );
}

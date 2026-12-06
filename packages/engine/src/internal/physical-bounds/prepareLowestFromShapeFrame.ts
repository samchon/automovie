import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import { physicalBoundsYAxis } from "./physicalBoundsYAxis";
import { rotateVectorY as rotateVectorYQuaternion } from "../rotation/quaternion/rotateVectorY";
import { PHYSICAL_SHAPE_BOUNDS_LOWEST_FROM_PARENT_AXIS_X } from "./PHYSICAL_SHAPE_BOUNDS_LOWEST_FROM_PARENT_AXIS_X";
import { PHYSICAL_SHAPE_BOUNDS_LOWEST_FROM_PARENT_AXIS_Z } from "./PHYSICAL_SHAPE_BOUNDS_LOWEST_FROM_PARENT_AXIS_Z";

export function prepareLowestFromShapeFrame(
  shape: Exclude<IAutoMoviePhysicalShape, { kind: "sphere" }>,
): (
  centerY: number,
  rotation: IAutoMovieRigidTransform["rotation"],
) => number {
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (centerY, rotation) => {
      const axis: number = rotateVectorYQuaternion(
        rotation,
        physicalBoundsYAxis,
      );
      return centerY - (Math.abs(axis) * halfLength + radius);
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (centerY, rotation) => {
      const x: number = rotateVectorYQuaternion(
        rotation,
        PHYSICAL_SHAPE_BOUNDS_LOWEST_FROM_PARENT_AXIS_X,
      );
      const y: number = rotateVectorYQuaternion(
        rotation,
        physicalBoundsYAxis,
      );
      const z: number = rotateVectorYQuaternion(
        rotation,
        PHYSICAL_SHAPE_BOUNDS_LOWEST_FROM_PARENT_AXIS_Z,
      );
      const extent: number =
        Math.abs(x) * half.x + Math.abs(y) * half.y + Math.abs(z) * half.z;
      return centerY - extent;
    };
  }
  if (shape.kind === "hull") {
    const { points } = shape;
    return (centerY, rotation) => {
      let minimum: number = Infinity;
      for (const point of points)
        minimum = Math.min(
          minimum,
          rotateVectorYQuaternion(rotation, point),
        );
      return centerY + minimum;
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

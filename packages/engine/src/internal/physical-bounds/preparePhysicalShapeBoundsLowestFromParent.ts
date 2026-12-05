import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { physicalBoundsYAxis } from "./physicalBoundsYAxis";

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
      AutoMovieEngineQuaternion.rotateVectorY(parentRotation, own.position) -
      radius;
  }
  const lowest: ReturnType<typeof prepareLowestFromShapeFrame> =
    prepareLowestFromShapeFrame(shape);
  return (parentY, parentRotation) =>
    lowest(
      parentY +
        AutoMovieEngineQuaternion.rotateVectorY(parentRotation, own.position),
      AutoMovieEngineQuaternion.multiply(parentRotation, own.rotation),
    );
}

function prepareLowestFromShapeFrame(
  shape: Exclude<IAutoMoviePhysicalShape, { kind: "sphere" }>,
): (
  centerY: number,
  rotation: IAutoMovieRigidTransform["rotation"],
) => number {
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (centerY, rotation) => {
      const axis: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        physicalBoundsYAxis,
      );
      return centerY - (Math.abs(axis) * halfLength + radius);
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (centerY, rotation) => {
      const x: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        AXIS_X,
      );
      const y: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        physicalBoundsYAxis,
      );
      const z: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        AXIS_Z,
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
          AutoMovieEngineQuaternion.rotateVectorY(rotation, point),
        );
      return centerY + minimum;
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

/**
 * Fixed unit directions are read without mutation by quaternion rotation.
 */
const AXIS_X: Readonly<IAutoMovieVector3> = { x: 1, y: 0, z: 0 };

/**
 * Third oriented-box column, shared without caller-owned geometry.
 */
const AXIS_Z: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 1 };

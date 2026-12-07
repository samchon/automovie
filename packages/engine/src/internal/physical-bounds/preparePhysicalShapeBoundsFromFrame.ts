import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { aboutPhysicalShapeBoundsFromFrame } from "./aboutPhysicalShapeBoundsFromFrame";
import { boundRotatedPhysicalBox } from "./boundRotatedPhysicalBox";
import { physicalBoundsYAxis } from "./physicalBoundsYAxis";
import { prepareSphereBounds } from "./prepareSphereBounds";

/**
 * Read world-axis bounds from the composed centre and rotation. After updating
 * hull extrema, the optional callback receives each fresh rotated offset in
 * vertex order and may take ownership of the vector.
 */
export function preparePhysicalShapeBoundsFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  center: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
  takeHullPoint?: (point: IAutoMovieVector3) => void,
) => IAutoMoviePhysicalShapeBounds.IResult {
  if (shape.kind === "sphere") return prepareSphereBounds(shape.radius);
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (center, rotation) => {
      const axis: IAutoMovieVector3 = rotateVectorQuaternion(
        rotation,
        physicalBoundsYAxis,
      );
      return aboutPhysicalShapeBoundsFromFrame(center, {
        x: Math.abs(axis.x) * halfLength + radius,
        y: Math.abs(axis.y) * halfLength + radius,
        z: Math.abs(axis.z) * halfLength + radius,
      });
    };
  }
  if (shape.kind === "hull") {
    const { points } = shape;
    return (center, rotation, takeHullPoint) => {
      // A hull's bounds are its vertices' bounds about the shape centre.
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      for (const point of points) {
        const world: IAutoMovieVector3 = rotateVectorQuaternion(
          rotation,
          point,
        );
        minX = Math.min(minX, world.x);
        minY = Math.min(minY, world.y);
        minZ = Math.min(minZ, world.z);
        maxX = Math.max(maxX, world.x);
        maxY = Math.max(maxY, world.y);
        maxZ = Math.max(maxZ, world.z);
        takeHullPoint?.(world);
      }
      return {
        min: { x: center.x + minX, y: center.y + minY, z: center.z + minZ },
        max: { x: center.x + maxX, y: center.y + maxY, z: center.z + maxZ },
      };
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (center, rotation) => boundRotatedPhysicalBox(
      center,
      rotation,
      half,
    );
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

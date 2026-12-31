import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVectorY } from "../rotation/quaternion/rotateVectorY";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { lowestTurnedPoint } from "./lowestTurnedPoint";
import { packSafeHullVertices } from "./packSafeHullVertices";

/**
 * Prepare a reader of a shape's lowest world Y from its composed centre Y and
 * unit rotation.
 *
 * The matrix is written once per read, and packed hull coordinates are scanned with it.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the support of a turned shape in the world
 */
export function prepareLowestFromShapeFrame(
  shape: Exclude<IAutoMoviePhysicalShape, { kind: "sphere" }>,
): (
  centerY: number,
  rotation: IAutoMovieRigidTransform["rotation"],
) => number {
  const matrix: Float64Array = new Float64Array(9);
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (centerY, rotation) => {
      writeRotationMatrix(
        matrix,
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      );
      return centerY - (Math.abs(matrix[4]!) * halfLength + radius);
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = { ...shape.halfExtents };
    return (centerY, rotation) => {
      writeRotationMatrix(
        matrix,
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      );
      return (
        centerY -
        (Math.abs(matrix[3]!) * half.x +
          Math.abs(matrix[4]!) * half.y +
          Math.abs(matrix[5]!) * half.z)
      );
    };
  }
  if (shape.kind === "hull") {
    const vertices = shape.hull?.vertices;
    const source = vertices?.length ? vertices : shape.points;
    const count: number = source.length;
    const coords = packSafeHullVertices(source);
    if (coords === undefined) {
      const held: readonly IAutoMovieVector3[] = source.map(
        ({ x, y, z }) => ({ x, y, z }),
      );
      return (centerY, rotation) => {
        let minimum: number = Infinity;
        for (let i: number = 0; i < count; ++i) {
          const y: number = rotateVectorY(rotation, held[i]!);
          if (y < minimum) minimum = y;
        }
        return centerY + minimum;
      };
    }
    return (centerY, rotation) => {
      writeRotationMatrix(
        matrix,
        rotation.x,
        rotation.y,
        rotation.z,
        rotation.w,
      );
      return centerY + lowestTurnedPoint(coords, matrix);
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "../convex-hull/physical-hull/PHYSICAL_HULL_COORDS";
import { rotateVectorY as rotateVectorYQuaternion } from "../rotation/quaternion/rotateVectorY";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { lowestTurnedPoint } from "./lowestTurnedPoint";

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
    const half: IAutoMovieVector3 = shape.halfExtents;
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
    const prepacked: Float64Array | undefined = (
      shape.hull as
        | (NonNullable<typeof shape.hull> & {
            readonly [PHYSICAL_HULL_COORDS]?: Float64Array;
          })
        | undefined
    )?.[PHYSICAL_HULL_COORDS];
    if (prepacked !== undefined && prepacked.length > 0) {
      return (centerY, rotation) => {
        writeRotationMatrix(
          matrix,
          rotation.x,
          rotation.y,
          rotation.z,
          rotation.w,
        );
        return centerY + lowestTurnedPoint(prepacked, matrix);
      };
    }
    const source: readonly IAutoMovieVector3[] =
      shape.hull !== undefined && shape.hull.vertices.length > 0
        ? shape.hull.vertices
        : shape.points;
    const count: number = source.length;
    const coords: Float64Array = new Float64Array(count * 3);
    let safe: boolean = true;
    for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
      const p: IAutoMovieVector3 = source[i]!;
      const px: number = p.x;
      const py: number = p.y;
      const pz: number = p.z;
      coords[o] = px;
      coords[o + 1] = py;
      coords[o + 2] = pz;
      if (
        Math.abs(px) >= 1e150 ||
        Math.abs(py) >= 1e150 ||
        Math.abs(pz) >= 1e150
      )
        safe = false;
    }
    if (!safe) {
      return (centerY, rotation) => {
        let minimum: number = Infinity;
        for (let i: number = 0; i < count; ++i) {
          const y: number = rotateVectorYQuaternion(rotation, source[i]!);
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

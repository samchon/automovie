import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "../convex-hull/physical-hull/PHYSICAL_HULL_COORDS";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { rotateVectorY as rotateVectorYQuaternion } from "../rotation/quaternion/rotateVectorY";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { lowestTurnedPoint } from "./lowestTurnedPoint";
import { physicalBoundsYAxis } from "./physicalBoundsYAxis";
import { prepareLowestFromShapeFrame } from "./prepareLowestFromShapeFrame";

/**
 * Apply the shape's local frame and read its minimum Y using the parent's
 * world Y and unit rotation.
 *
 * Pre-bakes fixed local offsets and hull vertices into the parent frame at
 * preparation so each read writes the parent rotation matrix once and makes no
 * object.
 */
export function preparePhysicalShapeBoundsLowestFromParent(
  shape: IAutoMoviePhysicalShape,
): (
  parentY: number,
  parentRotation: IAutoMovieRigidTransform["rotation"],
) => number {
  const matrix: Float64Array = new Float64Array(9);
  const own: IAutoMovieRigidTransform = shape.transform;
  const ox: number = own.position.x;
  const oy: number = own.position.y;
  const oz: number = own.position.z;
  const ownSafe: boolean =
    Math.abs(ox) < 1e150 && Math.abs(oy) < 1e150 && Math.abs(oz) < 1e150;
  if (shape.kind === "sphere") {
    const { radius } = shape;
    if (!ownSafe)
      return (parentY, parentRotation) =>
        parentY +
        rotateVectorYQuaternion(parentRotation, own.position) -
        radius;
    return (parentY, parentRotation) => {
      writeRotationMatrix(
        matrix,
        parentRotation.x,
        parentRotation.y,
        parentRotation.z,
        parentRotation.w,
      );
      return parentY + turnedY(ox, oy, oz) - radius;
    };
  }
  if (shape.kind === "capsule" && ownSafe) {
    const { halfLength, radius } = shape;
    const axis: IAutoMovieVector3 = rotateVectorQuaternion(
      own.rotation,
      physicalBoundsYAxis,
    );
    const ax: number = axis.x;
    const ay: number = axis.y;
    const az: number = axis.z;
    return (parentY, parentRotation) => {
      writeRotationMatrix(
        matrix,
        parentRotation.x,
        parentRotation.y,
        parentRotation.z,
        parentRotation.w,
      );
      const centerY: number = parentY + turnedY(ox, oy, oz);
      const axisY: number = turnedY(ax, ay, az);
      return centerY - (Math.abs(axisY) * halfLength + radius);
    };
  }
  if (shape.kind === "box" && ownSafe) {
    const half: IAutoMovieVector3 = shape.halfExtents;
    const lq: IAutoMovieQuaternion = own.rotation;
    const bx: number = lq.x;
    const by: number = lq.y;
    const bz: number = lq.z;
    const bw: number = lq.w;
    return (parentY, parentRotation) => {
      const px: number = parentRotation.x;
      const py: number = parentRotation.y;
      const pz: number = parentRotation.z;
      const pw: number = parentRotation.w;
      writeRotationMatrix(matrix, px, py, pz, pw);
      const centerY: number = parentY + turnedY(ox, oy, oz);
      // Inline world = parentRotation * own.rotation.
      const qx: number = pw * bx + px * bw + py * bz - pz * by;
      const qy: number = pw * by - px * bz + py * bw + pz * bx;
      const qz: number = pw * bz + px * by - py * bx + pz * bw;
      const qw: number = pw * bw - px * bx - py * by - pz * bz;
      writeRotationMatrix(matrix, qx, qy, qz, qw);
      return (
        centerY -
        (Math.abs(matrix[3]!) * half.x +
          Math.abs(matrix[4]!) * half.y +
          Math.abs(matrix[5]!) * half.z)
      );
    };
  }
  if (shape.kind === "hull" && ownSafe) {
    const oq: IAutoMovieQuaternion = own.rotation;
    const prepacked: Float64Array | undefined =
      oq.x === 0 && oq.y === 0 && oq.z === 0 && oq.w === 1
        ? (
            shape.hull as
              | (NonNullable<typeof shape.hull> & {
                  readonly [PHYSICAL_HULL_COORDS]?: Float64Array;
                })
              | undefined
          )?.[PHYSICAL_HULL_COORDS]
        : undefined;
    if (prepacked !== undefined && prepacked.length > 0) {
      const hasOffset: boolean = ox !== 0 || oy !== 0 || oz !== 0;
      return (parentY, parentRotation) => {
        writeRotationMatrix(
          matrix,
          parentRotation.x,
          parentRotation.y,
          parentRotation.z,
          parentRotation.w,
        );
        return (
          parentY +
          (hasOffset ? turnedY(ox, oy, oz) : 0) +
          lowestTurnedPoint(prepacked, matrix)
        );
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
      const rotated: IAutoMovieVector3 = rotateVectorQuaternion(
        own.rotation,
        source[i]!,
      );
      const px: number = ox + rotated.x;
      const py: number = oy + rotated.y;
      const pz: number = oz + rotated.z;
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
    if (safe) {
      return (parentY, parentRotation) => {
        writeRotationMatrix(
          matrix,
          parentRotation.x,
          parentRotation.y,
          parentRotation.z,
          parentRotation.w,
        );
        return parentY + lowestTurnedPoint(coords, matrix);
      };
    }
  }
  const lowest: ReturnType<typeof prepareLowestFromShapeFrame> =
    prepareLowestFromShapeFrame(shape);
  return (parentY, parentRotation) =>
    lowest(
      parentY + rotateVectorYQuaternion(parentRotation, own.position),
      multiplyQuaternion(parentRotation, own.rotation),
    );

  /** The Y of a vector that the matrix turns. */
  function turnedY(x: number, y: number, z: number): number {
    return matrix[3]! * x + matrix[4]! * y + matrix[5]! * z;
  }
}

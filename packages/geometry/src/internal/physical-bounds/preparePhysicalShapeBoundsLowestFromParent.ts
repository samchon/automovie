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
import { physicalBoundsYAxis } from "./physicalBoundsYAxis";
import { prepareLowestFromShapeFrame } from "./prepareLowestFromShapeFrame";

/**
 * Apply the shape's local frame and read its minimum Y using the parent's
 * world Y and unit rotation.
 *
 * Pre-bakes fixed local offsets and hull vertices into the parent frame at
 * preparation so each read computes one Y-row of the parent rotation matrix
 * with zero per-call object allocations.
 */
export function preparePhysicalShapeBoundsLowestFromParent(
  shape: IAutoMoviePhysicalShape,
): (
  parentY: number,
  parentRotation: IAutoMovieRigidTransform["rotation"],
) => number {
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
      const qx: number = parentRotation.x;
      const qy: number = parentRotation.y;
      const qz: number = parentRotation.z;
      const qw: number = parentRotation.w;
      const r10: number = 2 * (qx * qy + qw * qz);
      const r11: number = 1 - 2 * (qx * qx + qz * qz);
      const r12: number = 2 * (qy * qz - qw * qx);
      return parentY + (r10 * ox + r11 * oy + r12 * oz) - radius;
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
      const qx: number = parentRotation.x;
      const qy: number = parentRotation.y;
      const qz: number = parentRotation.z;
      const qw: number = parentRotation.w;
      const r10: number = 2 * (qx * qy + qw * qz);
      const r11: number = 1 - 2 * (qx * qx + qz * qz);
      const r12: number = 2 * (qy * qz - qw * qx);
      const centerY: number = parentY + (r10 * ox + r11 * oy + r12 * oz);
      const axisY: number = r10 * ax + r11 * ay + r12 * az;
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
      const pr10: number = 2 * (px * py + pw * pz);
      const pr11: number = 1 - 2 * (px * px + pz * pz);
      const pr12: number = 2 * (py * pz - pw * px);
      const centerY: number = parentY + (pr10 * ox + pr11 * oy + pr12 * oz);
      // Inline world = parentRotation * own.rotation.
      const qx: number = pw * bx + px * bw + py * bz - pz * by;
      const qy: number = pw * by - px * bz + py * bw + pz * bx;
      const qz: number = pw * bz + px * by - py * bx + pz * bw;
      const qw: number = pw * bw - px * bx - py * by - pz * bz;
      const r10: number = 2 * (qx * qy + qw * qz);
      const r11: number = 1 - 2 * (qx * qx + qz * qz);
      const r12: number = 2 * (qy * qz - qw * qx);
      return (
        centerY -
        (Math.abs(r10) * half.x +
          Math.abs(r11) * half.y +
          Math.abs(r12) * half.z)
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
      const coordLength: number = prepacked.length;
      const hasOffset: boolean = ox !== 0 || oy !== 0 || oz !== 0;
      return (parentY, parentRotation) => {
        const qx: number = parentRotation.x;
        const qy: number = parentRotation.y;
        const qz: number = parentRotation.z;
        const qw: number = parentRotation.w;
        const r10: number = 2 * (qx * qy + qw * qz);
        const r11: number = 1 - 2 * (qx * qx + qz * qz);
        const r12: number = 2 * (qy * qz - qw * qx);
        let minimum: number = Infinity;
        for (let o: number = 0; o < coordLength; o += 3) {
          const y: number =
            r10 * prepacked[o]! +
            r11 * prepacked[o + 1]! +
            r12 * prepacked[o + 2]!;
          if (y < minimum) minimum = y;
        }
        return (
          parentY +
          (hasOffset ? r10 * ox + r11 * oy + r12 * oz : 0) +
          minimum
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
      const coordLength: number = count * 3;
      return (parentY, parentRotation) => {
        const qx: number = parentRotation.x;
        const qy: number = parentRotation.y;
        const qz: number = parentRotation.z;
        const qw: number = parentRotation.w;
        const r10: number = 2 * (qx * qy + qw * qz);
        const r11: number = 1 - 2 * (qx * qx + qz * qz);
        const r12: number = 2 * (qy * qz - qw * qx);
        let minimum: number = Infinity;
        for (let o: number = 0; o < coordLength; o += 3) {
          const y: number =
            r10 * coords[o]! + r11 * coords[o + 1]! + r12 * coords[o + 2]!;
          if (y < minimum) minimum = y;
        }
        return parentY + minimum;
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
}

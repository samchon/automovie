import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PHYSICAL_HULL_COORDS } from "../convex-hull/physical-hull/PHYSICAL_HULL_COORDS";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { physicalBoundsYAxis } from "./physicalBoundsYAxis";
import { preparePhysicalShapeBoundsFromFrame } from "./preparePhysicalShapeBoundsFromFrame";

/** Compose the parent and local frames before reading world-axis bounds. */
export function preparePhysicalShapeBounds(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult {
  const own: IAutoMovieRigidTransform = shape.transform;
  const ox: number = own.position.x;
  const oy: number = own.position.y;
  const oz: number = own.position.z;
  const ownSafe: boolean =
    Math.abs(ox) < 1e150 && Math.abs(oy) < 1e150 && Math.abs(oz) < 1e150;
  if (shape.kind === "sphere" && ownSafe && Math.abs(shape.radius) < 1e150) {
    const { radius } = shape;
    const hasOffset: boolean = ox !== 0 || oy !== 0 || oz !== 0;
    return (pose) => {
      const origin: IAutoMovieVector3 = pose.position;
      const rot: IAutoMovieRigidTransform["rotation"] = pose.rotation;
      let cx: number = origin.x;
      let cy: number = origin.y;
      let cz: number = origin.z;
      if (hasOffset) {
        const qx: number = rot.x;
        const qy: number = rot.y;
        const qz: number = rot.z;
        const qw: number = rot.w;
        const tx: number = 2 * (qy * oz - qz * oy);
        const ty: number = 2 * (qz * ox - qx * oz);
        const tz: number = 2 * (qx * oy - qy * ox);
        cx += ox + qw * tx + (qy * tz - qz * ty);
        cy += oy + qw * ty + (qz * tx - qx * tz);
        cz += oz + qw * tz + (qx * ty - qy * tx);
      }
      return {
        min: { x: cx - radius, y: cy - radius, z: cz - radius },
        max: { x: cx + radius, y: cy + radius, z: cz + radius },
      };
    };
  }
  if (
    shape.kind === "capsule" &&
    ownSafe &&
    Math.abs(shape.halfLength) < 1e150 &&
    Math.abs(shape.radius) < 1e150
  ) {
    const { halfLength, radius } = shape;
    const axis: IAutoMovieVector3 = rotateVectorQuaternion(
      own.rotation,
      physicalBoundsYAxis,
    );
    const ax: number = axis.x;
    const ay: number = axis.y;
    const az: number = axis.z;
    const hasOffset: boolean = ox !== 0 || oy !== 0 || oz !== 0;
    return (pose) => {
      const origin: IAutoMovieVector3 = pose.position;
      const rot: IAutoMovieRigidTransform["rotation"] = pose.rotation;
      const qx: number = rot.x;
      const qy: number = rot.y;
      const qz: number = rot.z;
      const qw: number = rot.w;
      const xx: number = 2 * qx * qx;
      const yy: number = 2 * qy * qy;
      const zz: number = 2 * qz * qz;
      const xy: number = 2 * qx * qy;
      const xz: number = 2 * qx * qz;
      const yz: number = 2 * qy * qz;
      const wx: number = 2 * qw * qx;
      const wy: number = 2 * qw * qy;
      const wz: number = 2 * qw * qz;
      const m00: number = 1 - yy - zz;
      const m01: number = xy - wz;
      const m02: number = xz + wy;
      const m10: number = xy + wz;
      const m11: number = 1 - xx - zz;
      const m12: number = yz - wx;
      const m20: number = xz - wy;
      const m21: number = yz + wx;
      const m22: number = 1 - xx - yy;
      const cx: number = hasOffset
        ? origin.x + (m00 * ox + m01 * oy + m02 * oz)
        : origin.x;
      const cy: number = hasOffset
        ? origin.y + (m10 * ox + m11 * oy + m12 * oz)
        : origin.y;
      const cz: number = hasOffset
        ? origin.z + (m20 * ox + m21 * oy + m22 * oz)
        : origin.z;
      const ex: number = Math.abs(m00 * ax + m01 * ay + m02 * az) * halfLength +
        radius;
      const ey: number = Math.abs(m10 * ax + m11 * ay + m12 * az) * halfLength +
        radius;
      const ez: number = Math.abs(m20 * ax + m21 * ay + m22 * az) * halfLength +
        radius;
      return {
        min: { x: cx - ex, y: cy - ey, z: cz - ez },
        max: { x: cx + ex, y: cy + ey, z: cz + ez },
      };
    };
  }
  if (shape.kind === "box" && ownSafe) {
    const half: IAutoMovieVector3 = shape.halfExtents;
    const hx: number = half.x;
    const hy: number = half.y;
    const hz: number = half.z;
    if (Math.abs(hx) < 1e150 && Math.abs(hy) < 1e150 && Math.abs(hz) < 1e150) {
      const lq: IAutoMovieRigidTransform["rotation"] = own.rotation;
      const bx: number = lq.x;
      const by: number = lq.y;
      const bz: number = lq.z;
      const bw: number = lq.w;
      const hasOffset: boolean = ox !== 0 || oy !== 0 || oz !== 0;
      return (pose) => {
        const origin: IAutoMovieVector3 = pose.position;
        const rot: IAutoMovieRigidTransform["rotation"] = pose.rotation;
        const px: number = rot.x;
        const py: number = rot.y;
        const pz: number = rot.z;
        const pw: number = rot.w;
        let cx: number = origin.x;
        let cy: number = origin.y;
        let cz: number = origin.z;
        if (hasOffset) {
          const tx: number = 2 * (py * oz - pz * oy);
          const ty: number = 2 * (pz * ox - px * oz);
          const tz: number = 2 * (px * oy - py * ox);
          cx += ox + pw * tx + (py * tz - pz * ty);
          cy += oy + pw * ty + (pz * tx - px * tz);
          cz += oz + pw * tz + (px * ty - py * tx);
        }
        const qx: number = pw * bx + px * bw + py * bz - pz * by;
        const qy: number = pw * by - px * bz + py * bw + pz * bx;
        const qz: number = pw * bz + px * by - py * bx + pz * bw;
        const qw: number = pw * bw - px * bx - py * by - pz * bz;
        const xx: number = 2 * qx * qx;
        const yy: number = 2 * qy * qy;
        const zz: number = 2 * qz * qz;
        const xy: number = 2 * qx * qy;
        const xz: number = 2 * qx * qz;
        const yz: number = 2 * qy * qz;
        const wx: number = 2 * qw * qx;
        const wy: number = 2 * qw * qy;
        const wz: number = 2 * qw * qz;
        const ex: number =
          Math.abs(1 - yy - zz) * hx +
            Math.abs(xy - wz) * hy +
            Math.abs(xz + wy) * hz;
        const ey: number =
          Math.abs(xy + wz) * hx +
            Math.abs(1 - xx - zz) * hy +
            Math.abs(yz - wx) * hz;
        const ez: number =
          Math.abs(xz - wy) * hx +
            Math.abs(yz + wx) * hy +
            Math.abs(1 - xx - yy) * hz;
        return {
          min: { x: cx - ex, y: cy - ey, z: cz - ez },
          max: { x: cx + ex, y: cy + ey, z: cz + ez },
        };
      };
    }
  }
  if (shape.kind === "hull" && ownSafe) {
    const oq: IAutoMovieRigidTransform["rotation"] = own.rotation;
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
      return (pose) => {
        const origin: IAutoMovieVector3 = pose.position;
        const rot: IAutoMovieRigidTransform["rotation"] = pose.rotation;
        const qx: number = rot.x;
        const qy: number = rot.y;
        const qz: number = rot.z;
        const qw: number = rot.w;
        const xx: number = 2 * qx * qx;
        const yy: number = 2 * qy * qy;
        const zz: number = 2 * qz * qz;
        const xy: number = 2 * qx * qy;
        const xz: number = 2 * qx * qz;
        const yz: number = 2 * qy * qz;
        const wx: number = 2 * qw * qx;
        const wy: number = 2 * qw * qy;
        const wz: number = 2 * qw * qz;
        const m00: number = 1 - yy - zz;
        const m01: number = xy - wz;
        const m02: number = xz + wy;
        const m10: number = xy + wz;
        const m11: number = 1 - xx - zz;
        const m12: number = yz - wx;
        const m20: number = xz - wy;
        const m21: number = yz + wx;
        const m22: number = 1 - xx - yy;
        let minX: number = Infinity;
        let minY: number = Infinity;
        let minZ: number = Infinity;
        let maxX: number = -Infinity;
        let maxY: number = -Infinity;
        let maxZ: number = -Infinity;
        for (let o: number = 0; o < coordLength; o += 3) {
          const px: number = prepacked[o]!;
          const py: number = prepacked[o + 1]!;
          const pz: number = prepacked[o + 2]!;
          const x: number = m00 * px + m01 * py + m02 * pz;
          const y: number = m10 * px + m11 * py + m12 * pz;
          const z: number = m20 * px + m21 * py + m22 * pz;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (z < minZ) minZ = z;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          if (z > maxZ) maxZ = z;
        }
        const cx: number = hasOffset
          ? origin.x + (m00 * ox + m01 * oy + m02 * oz)
          : origin.x;
        const cy: number = hasOffset
          ? origin.y + (m10 * ox + m11 * oy + m12 * oz)
          : origin.y;
        const cz: number = hasOffset
          ? origin.z + (m20 * ox + m21 * oy + m22 * oz)
          : origin.z;
        return {
          min: { x: cx + minX, y: cy + minY, z: cz + minZ },
          max: { x: cx + maxX, y: cy + maxY, z: cz + maxZ },
        };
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
      return (pose) => {
        const origin: IAutoMovieVector3 = pose.position;
        const rot: IAutoMovieRigidTransform["rotation"] = pose.rotation;
        const qx: number = rot.x;
        const qy: number = rot.y;
        const qz: number = rot.z;
        const qw: number = rot.w;
        const xx: number = 2 * qx * qx;
        const yy: number = 2 * qy * qy;
        const zz: number = 2 * qz * qz;
        const xy: number = 2 * qx * qy;
        const xz: number = 2 * qx * qz;
        const yz: number = 2 * qy * qz;
        const wx: number = 2 * qw * qx;
        const wy: number = 2 * qw * qy;
        const wz: number = 2 * qw * qz;
        const m00: number = 1 - yy - zz;
        const m01: number = xy - wz;
        const m02: number = xz + wy;
        const m10: number = xy + wz;
        const m11: number = 1 - xx - zz;
        const m12: number = yz - wx;
        const m20: number = xz - wy;
        const m21: number = yz + wx;
        const m22: number = 1 - xx - yy;
        let minX: number = Infinity;
        let minY: number = Infinity;
        let minZ: number = Infinity;
        let maxX: number = -Infinity;
        let maxY: number = -Infinity;
        let maxZ: number = -Infinity;
        for (let o: number = 0; o < coordLength; o += 3) {
          const px: number = coords[o]!;
          const py: number = coords[o + 1]!;
          const pz: number = coords[o + 2]!;
          const x: number = m00 * px + m01 * py + m02 * pz;
          const y: number = m10 * px + m11 * py + m12 * pz;
          const z: number = m20 * px + m21 * py + m22 * pz;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (z < minZ) minZ = z;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          if (z > maxZ) maxZ = z;
        }
        return {
          min: { x: origin.x + minX, y: origin.y + minY, z: origin.z + minZ },
          max: { x: origin.x + maxX, y: origin.y + maxY, z: origin.z + maxZ },
        };
      };
    }
  }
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
    return fromFrame(center, multiplyQuaternion(pose.rotation, own.rotation));
  };
}

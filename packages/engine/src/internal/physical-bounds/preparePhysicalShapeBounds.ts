import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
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
  if (shape.kind === "hull" && ownSafe) {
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

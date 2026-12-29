import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { rotateVector as rotateVectorQuaternion } from "../../rotation/quaternion/rotateVector";
import { dot } from "../../vectors/vector3/dot";
import { normalize } from "../../vectors/vector3/normalize";
import type { IPlacedPhysicalShapeSupport } from "./IPlacedPhysicalShapeSupport";
import { prepareHullSupport } from "./prepareHullSupport";

const LOW_SCALE: number = powBinary64(2, -511);
const HIGH_SCALE: number = powBinary64(2, 511);

/**
 * Prepare a placed collider's world support point along a world direction.
 *
 * The support `s(d) = argmax_{p in S} p . d` is how GJK and EPA query a convex
 * solid (Gilbert, Johnson and Keerthi 1988; van den Bergen 2003, ch. 4). A
 * sphere's is its centre plus the radius along the direction; a capsule's the
 * farther axis end plus the radius; a box's the corner matching the
 * direction's signs; a hull's the vertex of greatest dot product. The
 * direction's length is unused, and a zero direction keeps the same sign and
 * tie choices.
 */
export function prepareReadShapeSupport(
  shape: IAutoMoviePhysicalShape,
): (
  placed: IPlacedPhysicalShapeSupport,
) => (direction: IAutoMovieVector3) => IAutoMovieVector3 {
  if (shape.kind === "box") {
    const hx: number = shape.halfExtents.x;
    const hy: number = shape.halfExtents.y;
    const hz: number = shape.halfExtents.z;
    return (placed) => {
      const inv: IAutoMovieQuaternion = placed.inverse;
      const rot: IAutoMovieQuaternion = placed.rotation;
      const cx: number = placed.centre.x;
      const cy: number = placed.centre.y;
      const cz: number = placed.centre.z;
      const ix: number = inv.x;
      const iy: number = inv.y;
      const iz: number = inv.z;
      const iw: number = inv.w;
      return (direction) => {
        const dx: number = direction.x;
        const dy: number = direction.y;
        const dz: number = direction.z;
        const tx: number = 2 * (iy * dz - iz * dy);
        const ty: number = 2 * (iz * dx - ix * dz);
        const tz: number = 2 * (ix * dy - iy * dx);
        let lx: number = dx + iw * tx + (iy * tz - iz * ty);
        let ly: number = dy + iw * ty + (iz * tx - ix * tz);
        let lz: number = dz + iw * tz + (ix * ty - iy * tx);
        if (
          !(
            Math.abs(lx) < Infinity &&
            Math.abs(ly) < Infinity &&
            Math.abs(lz) < Infinity
          )
        ) {
          const recovered: IAutoMovieVector3 = rotateVectorQuaternion(
            inv,
            direction,
          );
          lx = recovered.x;
          ly = recovered.y;
          lz = recovered.z;
        }
        return rotateAndTranslate(
          rot,
          lx >= 0 ? hx : -hx,
          ly >= 0 ? hy : -hy,
          lz >= 0 ? hz : -hz,
          cx,
          cy,
          cz,
        );
      };
    };
  }
  if (shape.kind === "sphere") {
    const radius: number = shape.radius;
    return (placed) => {
      const inv: IAutoMovieQuaternion = placed.inverse;
      const rot: IAutoMovieQuaternion = placed.rotation;
      const cx: number = placed.centre.x;
      const cy: number = placed.centre.y;
      const cz: number = placed.centre.z;
      return (direction) => {
        const local: IAutoMovieVector3 = rotateVectorQuaternion(inv, direction);
        const length: number = vecLen(local.x, local.y, local.z);
        if (length > 0)
          return rotateAndTranslate(
            rot,
            (local.x / length) * radius,
            (local.y / length) * radius,
            (local.z / length) * radius,
            cx,
            cy,
            cz,
          );
        return rotateAndTranslate(rot, 0, 0, 0, cx, cy, cz);
      };
    };
  }
  if (shape.kind === "capsule") {
    const radius: number = shape.radius;
    const halfLength: number = shape.halfLength;
    return (placed) => {
      const inv: IAutoMovieQuaternion = placed.inverse;
      const rot: IAutoMovieQuaternion = placed.rotation;
      const cx: number = placed.centre.x;
      const cy: number = placed.centre.y;
      const cz: number = placed.centre.z;
      return (direction) => {
        const local: IAutoMovieVector3 = rotateVectorQuaternion(inv, direction);
        const length: number = vecLen(local.x, local.y, local.z);
        const ax: number = length > 0 ? local.x / length : 0;
        const ay: number = length > 0 ? local.y / length : 0;
        const az: number = length > 0 ? local.z / length : 0;
        return rotateAndTranslate(
          rot,
          ax * radius,
          (ay >= 0 ? halfLength : -halfLength) + ay * radius,
          az * radius,
          cx,
          cy,
          cz,
        );
      };
    };
  }
  if (shape.kind === "hull") {
    if (shape.affineCapsule) {
      const { a, b, radii } = shape.affineCapsule;
      // The support of A times the unit ball is A normalize(A^T d).
      return ({ inverse, rotation, centre }) => (direction) => {
        const d = rotateVectorQuaternion(inverse, normalize(direction));
        const end = dot(a, d) > dot(b, d) ? a : b;
        const unit = normalize({ x: d.x * radii.x, y: d.y * radii.y, z: d.z * radii.z });
        return rotateAndTranslate(rotation,
          end.x + radii.x * unit.x, end.y + radii.y * unit.y, end.z + radii.z * unit.z,
          centre.x, centre.y, centre.z);
      };
    }
    const points: readonly IAutoMovieVector3[] = shape.points;
    const support = prepareHullSupport(points);
    return (placed) => {
      const inv: IAutoMovieQuaternion = placed.inverse;
      const rot: IAutoMovieQuaternion = placed.rotation;
      const cx: number = placed.centre.x;
      const cy: number = placed.centre.y;
      const cz: number = placed.centre.z;
      return (direction) => {
        const local: IAutoMovieVector3 = rotateVectorQuaternion(inv, direction);
        const lx: number = local.x;
        const ly: number = local.y;
        const lz: number = local.z;
        const id = support(lx, ly, lz, (i) => {
          const candidate: IAutoMovieVector3 = points[i]!;
          return candidate.x * lx + candidate.y * ly + candidate.z * lz;
        });
        const point = points[id]!;
        return rotateAndTranslate(rot, point.x, point.y, point.z, cx, cy, cz);
      };
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

function vecLen(x: number, y: number, z: number): number {
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return largest > 0 && (largest < LOW_SCALE || largest > HIGH_SCALE)
    ? hypotBinary64(x, y, z)
    : Math.sqrt(x * x + y * y + z * z);
}

/**
 * Rotate `(vx, vy, vz)` by `q` and add `(cx, cy, cz)` in exact `readRotatedVector`
 * order, falling back to `rotateVectorQuaternion` only on extreme overflow.
 */
function rotateAndTranslate(
  q: IAutoMovieQuaternion,
  vx: number,
  vy: number,
  vz: number,
  cx: number,
  cy: number,
  cz: number,
): IAutoMovieVector3 {
  const qx: number = q.x;
  const qy: number = q.y;
  const qz: number = q.z;
  const qw: number = q.w;
  const tx: number = 2 * (qy * vz - qz * vy);
  const ty: number = 2 * (qz * vx - qx * vz);
  const tz: number = 2 * (qx * vy - qy * vx);
  const rx: number = vx + qw * tx + (qy * tz - qz * ty);
  const ry: number = vy + qw * ty + (qz * tx - qx * tz);
  const rz: number = vz + qw * tz + (qx * ty - qy * tx);
  if (
    Math.abs(rx) < Infinity &&
    Math.abs(ry) < Infinity &&
    Math.abs(rz) < Infinity
  )
    return { x: cx + rx, y: cy + ry, z: cz + rz };
  const recovered: IAutoMovieVector3 = rotateVectorQuaternion(q, {
    x: vx,
    y: vy,
    z: vz,
  });
  return {
    x: cx + recovered.x,
    y: cy + recovered.y,
    z: cz + recovered.z,
  };
}

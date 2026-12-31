import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { upperSum } from "../shape-separation/upperSum";
import { boundTurnedBox } from "./boundTurnedBox";
import { boundTurnedPoints } from "./boundTurnedPoints";
import { physicalBoundsYAxis } from "./physicalBoundsYAxis";
import { packSafeHullVertices } from "./packSafeHullVertices";
import { preparePhysicalShapeBoundsFromFrame } from "./preparePhysicalShapeBoundsFromFrame";

/**
 * Compose the parent and local frames before reading world-axis bounds.
 * With `outward`, include placement rounding for broad-phase rejection.
 */
export function preparePhysicalShapeBounds(
  shape: IAutoMoviePhysicalShape,
  outward: boolean = false,
): (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult {
  const { position, rotation } = shape.transform;
  const own: IAutoMovieRigidTransform = {
    position: { ...position },
    rotation: { ...rotation },
  };
  const radius = shape.kind === "sphere" ? shape.radius : undefined;
  const read = prepareBounds(shape, own, radius);
  if (!outward) return read;
  const { x, y, z } = own.position;
  const offset = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return (pose) => {
    const { position: p, rotation: q } = pose;
    if (radius !== undefined && (!offset || (q.x === 0 && q.y === 0 && q.z === 0))) {
      // Two directed sums suffice even when subtracting the radius exposes
      // a bit lost by adding the local offset to the parent translation.
      return {
        min: {
          x: -upperSum(upperSum(-p.x, -x), radius),
          y: -upperSum(upperSum(-p.y, -y), radius),
          z: -upperSum(upperSum(-p.z, -z), radius),
        },
        max: {
          x: upperSum(upperSum(p.x, x), radius),
          y: upperSum(upperSum(p.y, y), radius),
          z: upperSum(upperSum(p.z, z), radius),
        },
      };
    }
    const { min, max } = read(pose);
    // Unit turns preserve length. Even if the translations cancel, each
    // local coordinate is bounded by sqrt(3) times the sum of the world,
    // parent and local offset maxima. No second hull traversal is needed.
    const size = Math.max(
      offset, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z),
      -min.x, max.x, -min.y, max.y, -min.z, max.z,
    );
    // A shape's own point is then at most 5.2 times `size` from its origin. A turn of it
    // passes at most ten half-epsilon roundings over terms of six times its length, or
    // composes a matrix whose entries err by at most twenty epsilons. With unit quaternions
    // rounded to binary64, the translations and the extent sums, both forms err by under
    // 300 epsilons of `size`. The rest is room, 0.2 picometres at one metre.
    const error = 1024 * (Number.EPSILON * size + Number.MIN_VALUE);
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] = -upperSum(-min[axis], error);
      max[axis] = upperSum(max[axis], error);
    }
    return { min, max };
  };
}

function prepareBounds(
  shape: IAutoMoviePhysicalShape,
  own: IAutoMovieRigidTransform,
  sphereRadius: number | undefined,
): (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult {
  const matrix: Float64Array = new Float64Array(9);
  const ox: number = own.position.x;
  const oy: number = own.position.y;
  const oz: number = own.position.z;
  const ownSafe: boolean =
    Math.abs(ox) < 1e150 && Math.abs(oy) < 1e150 && Math.abs(oz) < 1e150;
  if (sphereRadius !== undefined && ownSafe && Math.abs(sphereRadius) < 1e150) {
    const radius = sphereRadius;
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
    const axis: IAutoMovieVector3 = rotateVector(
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
      writeRotationMatrix(matrix, rot.x, rot.y, rot.z, rot.w);
      const cx: number = hasOffset ? origin.x + turned(0) : origin.x;
      const cy: number = hasOffset ? origin.y + turned(3) : origin.y;
      const cz: number = hasOffset ? origin.z + turned(6) : origin.z;
      const reach = (row: number): number =>
        Math.abs(
          matrix[row]! * ax + matrix[row + 1]! * ay + matrix[row + 2]! * az,
        ) *
          halfLength +
        radius;
      const [ex, ey, ez] = [reach(0), reach(3), reach(6)];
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
        writeRotationMatrix(matrix, qx, qy, qz, qw);
        return boundTurnedBox(matrix, cx, cy, cz, hx, hy, hz);
      };
    }
  }
  if (shape.kind === "hull" && ownSafe) {
    const oq: IAutoMovieRigidTransform["rotation"] = own.rotation;
    const vertices = shape.hull?.vertices;
    const prepacked = vertices && oq.x === 0 && oq.y === 0 && oq.z === 0 && oq.w === 1
      ? packSafeHullVertices(vertices)
      : undefined;
    if (prepacked !== undefined && prepacked.length > 0) {
      const hasOffset: boolean = ox !== 0 || oy !== 0 || oz !== 0;
      return (pose) => {
        const origin: IAutoMovieVector3 = pose.position;
        const rot: IAutoMovieRigidTransform["rotation"] = pose.rotation;
        writeRotationMatrix(matrix, rot.x, rot.y, rot.z, rot.w);
        return boundTurnedPoints(
          prepacked,
          matrix,
          hasOffset ? origin.x + turned(0) : origin.x,
          hasOffset ? origin.y + turned(3) : origin.y,
          hasOffset ? origin.z + turned(6) : origin.z,
        );
      };
    }
    const source: readonly IAutoMovieVector3[] =
      vertices?.length ? vertices : shape.points;
    const count: number = source.length;
    const coords: Float64Array = new Float64Array(count * 3);
    let safe: boolean = true;
    for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
      const rotated: IAutoMovieVector3 = rotateVector(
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
      return (pose) => {
        const origin: IAutoMovieVector3 = pose.position;
        const rot: IAutoMovieRigidTransform["rotation"] = pose.rotation;
        writeRotationMatrix(matrix, rot.x, rot.y, rot.z, rot.w);
        return boundTurnedPoints(coords, matrix, origin.x, origin.y, origin.z);
      };
    }
  }
  const fromFrame: ReturnType<typeof preparePhysicalShapeBoundsFromFrame> =
    preparePhysicalShapeBoundsFromFrame(
      shape.kind === "box"
        ? { ...shape, halfExtents: { ...shape.halfExtents } }
        : shape,
    );
  return (pose) => {
    // Read the parent position before rotation, as the original add operands do.
    const origin: IAutoMovieVector3 = pose.position;
    const center: IAutoMovieVector3 = rotateVector(
      pose.rotation,
      own.position,
    );
    center.x = origin.x + center.x;
    center.y = origin.y + center.y;
    center.z = origin.z + center.z;
    return fromFrame(center, multiply(pose.rotation, own.rotation));
  };

  /** One coordinate of the turned offset of the shape, by the row that starts there. */
  function turned(row: number): number {
    return matrix[row]! * ox + matrix[row + 1]! * oy + matrix[row + 2]! * oz;
  }
}

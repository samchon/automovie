import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { readGjkCorePoints } from "./readGjkCorePoints";

/**
 * Prepare a shape as a support solid at its parent pose, in world metres.
 *
 * The core is a sphere's centre, a capsule's axis ends, a box's corners or a
 * hull's vertices, widened by the sphere's or capsule's radius. Core vertices
 * are packed once into a flat `Float64Array` and transformed via a single 3x3
 * rotation matrix per placement.
 */
export function preparePhysicalShapeGjkSolid(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => AutoMovieEnginePhysicsGjkTypes.ISolid {
  const ownPx: number = shape.transform.position.x;
  const ownPy: number = shape.transform.position.y;
  const ownPz: number = shape.transform.position.z;
  const hasOwnPos: boolean = ownPx !== 0 || ownPy !== 0 || ownPz !== 0;
  const ownQx: number = shape.transform.rotation.x;
  const ownQy: number = shape.transform.rotation.y;
  const ownQz: number = shape.transform.rotation.z;
  const ownQw: number = shape.transform.rotation.w;
  const hasOwnRot: boolean =
    ownQx !== 0 || ownQy !== 0 || ownQz !== 0 || ownQw !== 1;
  // A sphere's one point is its centre, which no rotation moves.
  const core: readonly IAutoMovieVector3[] | undefined =
    shape.kind === "hull" ? shape.points : readGjkCorePoints(shape);
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;

  if (core === undefined) {
    return (pose) => {
      const pp: IAutoMovieVector3 = pose.position;
      if (!hasOwnPos)
        return { points: [{ x: pp.x, y: pp.y, z: pp.z }], radius };
      const q: IAutoMovieQuaternion = pose.rotation;
      const tx: number = 2 * (q.y * ownPz - q.z * ownPy);
      const ty: number = 2 * (q.z * ownPx - q.x * ownPz);
      const tz: number = 2 * (q.x * ownPy - q.y * ownPx);
      return {
        points: [
          {
            x: pp.x + ownPx + q.w * tx + (q.y * tz - q.z * ty),
            y: pp.y + ownPy + q.w * ty + (q.z * tx - q.x * tz),
            z: pp.z + ownPz + q.w * tz + (q.x * ty - q.y * tx),
          },
        ],
        radius,
      };
    };
  }

  const count: number = core.length;
  const coords: Float64Array = new Float64Array(count * 3);
  for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
    const p: IAutoMovieVector3 = core[i]!;
    coords[o] = p.x;
    coords[o + 1] = p.y;
    coords[o + 2] = p.z;
  }

  return (pose) => {
    const pp: IAutoMovieVector3 = pose.position;
    const pq: IAutoMovieQuaternion = pose.rotation;
    const pqx: number = pq.x;
    const pqy: number = pq.y;
    const pqz: number = pq.z;
    const pqw: number = pq.w;

    let cx: number = pp.x;
    let cy: number = pp.y;
    let cz: number = pp.z;
    if (hasOwnPos) {
      const tx: number = 2 * (pqy * ownPz - pqz * ownPy);
      const ty: number = 2 * (pqz * ownPx - pqx * ownPz);
      const tz: number = 2 * (pqx * ownPy - pqy * ownPx);
      cx += ownPx + pqw * tx + (pqy * tz - pqz * ty);
      cy += ownPy + pqw * ty + (pqz * tx - pqx * tz);
      cz += ownPz + pqw * tz + (pqx * ty - pqy * tx);
    }

    let qx: number;
    let qy: number;
    let qz: number;
    let qw: number;
    if (hasOwnRot) {
      qx = pqw * ownQx + pqx * ownQw + pqy * ownQz - pqz * ownQy;
      qy = pqw * ownQy - pqx * ownQz + pqy * ownQw + pqz * ownQx;
      qz = pqw * ownQz + pqx * ownQy - pqy * ownQx + pqz * ownQw;
      qw = pqw * ownQw - pqx * ownQx - pqy * ownQy - pqz * ownQz;
    } else {
      qx = pqx;
      qy = pqy;
      qz = pqz;
      qw = pqw;
    }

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

    const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(count);
    for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
      const px: number = coords[o]!;
      const py: number = coords[o + 1]!;
      const pz: number = coords[o + 2]!;
      points[i] = {
        x: cx + m00 * px + m01 * py + m02 * pz,
        y: cy + m10 * px + m11 * py + m12 * pz,
        z: cz + m20 * px + m21 * py + m22 * pz,
      };
    }
    return { points, radius };
  };
}

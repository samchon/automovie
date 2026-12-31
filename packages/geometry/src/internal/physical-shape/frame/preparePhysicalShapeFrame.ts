import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IPhysicalShapeFrame } from "./IPhysicalShapeFrame";

/**
 * Prepare a shape's world frame from its parent pose.
 *
 * The pose is composed with the shape's own transform; the rotation product
 * is not renormalized. The transform is bound here, as the geometry beside it is.
 */
export function preparePhysicalShapeFrame(
  shape: Pick<IAutoMoviePhysicalShape, "transform">,
): (pose: IAutoMovieRigidTransform) => IPhysicalShapeFrame {
  const own: IAutoMovieRigidTransform = shape.transform;
  const op: IAutoMovieVector3 = { ...own.position };
  const oq: IAutoMovieQuaternion = { ...own.rotation };
  return (pose) => {
    const pp: IAutoMovieVector3 = pose.position;
    const pq: IAutoMovieQuaternion = pose.rotation;
    const px: number = op.x;
    const py: number = op.y;
    const pz: number = op.z;
    let centre: IAutoMovieVector3;
    if (px === 0 && py === 0 && pz === 0) {
      centre = { x: pp.x, y: pp.y, z: pp.z };
    } else if (
      Math.abs(px) >= 1e140 ||
      Math.abs(py) >= 1e140 ||
      Math.abs(pz) >= 1e140
    ) {
      const rotated: IAutoMovieVector3 = rotateVector(pq, op);
      centre = {
        x: pp.x + rotated.x,
        y: pp.y + rotated.y,
        z: pp.z + rotated.z,
      };
    } else {
      const qx: number = pq.x;
      const qy: number = pq.y;
      const qz: number = pq.z;
      const qw: number = pq.w;
      const tx: number = 2 * (qy * pz - qz * py);
      const ty: number = 2 * (qz * px - qx * pz);
      const tz: number = 2 * (qx * py - qy * px);
      centre = {
        x: pp.x + px + qw * tx + (qy * tz - qz * ty),
        y: pp.y + py + qw * ty + (qz * tx - qx * tz),
        z: pp.z + pz + qw * tz + (qx * ty - qy * tx),
      };
    }

    const oqx: number = oq.x;
    const oqy: number = oq.y;
    const oqz: number = oq.z;
    const oqw: number = oq.w;
    let rotation: IAutoMovieQuaternion;
    if (oqx === 0 && oqy === 0 && oqz === 0 && oqw === 1) {
      rotation = { x: pq.x, y: pq.y, z: pq.z, w: pq.w };
    } else {
      const pqx: number = pq.x;
      const pqy: number = pq.y;
      const pqz: number = pq.z;
      const pqw: number = pq.w;
      rotation = {
        x: pqw * oqx + pqx * oqw + pqy * oqz - pqz * oqy,
        y: pqw * oqy - pqx * oqz + pqy * oqw + pqz * oqx,
        z: pqw * oqz + pqx * oqy - pqy * oqx + pqz * oqw,
        w: pqw * oqw - pqx * oqx - pqy * oqy - pqz * oqz,
      };
    }
    return { centre, rotation };
  };
}

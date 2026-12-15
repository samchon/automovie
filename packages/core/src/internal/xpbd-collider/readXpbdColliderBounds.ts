import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdCollider } from "../../physics/collision/AutoMovieCoreXpbdCollider";
import { boundRotatedPhysicalBox } from "../physical-bounds/boundRotatedPhysicalBox";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../vectors/vector3/add";

/** Bound the collider's local box at its current shape frame. */
export function readXpbdColliderBounds(
  rotation: IAutoMovieQuaternion,
  translation: IAutoMovieVector3,
  box: AutoMovieCoreXpbdCollider.IBox,
): IAutoMoviePhysicalShapeBounds.IResult {
  const bc: IAutoMovieVector3 = box.centre;
  const qx: number = rotation.x;
  const qy: number = rotation.y;
  const qz: number = rotation.z;
  const qw: number = rotation.w;

  // Compute rotation-matrix columns with the exact arithmetic of
  // readRotatedVector on (1,0,0), (0,1,0), (0,0,1).
  const ty0: number = 2 * qz;
  const tz0: number = 2 * -qy;
  const xx: number = 1 + (qy * tz0 - qz * ty0);
  const xy: number = qw * ty0 - qx * tz0;
  const xz: number = qw * tz0 + qx * ty0;

  const tx1: number = 2 * -qz;
  const tz1: number = 2 * qx;
  const yx: number = qw * tx1 + qy * tz1;
  const yy: number = 1 + (qz * tx1 - qx * tz1);
  const yz: number = qw * tz1 - qy * tx1;

  const tx2: number = 2 * qy;
  const ty2: number = 2 * -qx;
  const zx: number = qw * tx2 - qz * ty2;
  const zy: number = qw * ty2 + qz * tx2;
  const zz: number = 1 + (qx * ty2 - qy * tx2);

  let cx: number = translation.x;
  let cy: number = translation.y;
  let cz: number = translation.z;
  const nonZeroCentre: boolean = bc.x !== 0 || bc.y !== 0 || bc.z !== 0;
  if (nonZeroCentre) {
    const tx: number = 2 * (qy * bc.z - qz * bc.y);
    const ty: number = 2 * (qz * bc.x - qx * bc.z);
    const tz: number = 2 * (qx * bc.y - qy * bc.x);
    cx += bc.x + qw * tx + (qy * tz - qz * ty);
    cy += bc.y + qw * ty + (qz * tx - qx * tz);
    cz += bc.z + qw * tz + (qx * ty - qy * tx);
  }

  const hx: number = box.half.x;
  const hy: number = box.half.y;
  const hz: number = box.half.z;
  const ex: number = Math.abs(xx) * hx + Math.abs(yx) * hy + Math.abs(zx) * hz;
  const ey: number = Math.abs(xy) * hx + Math.abs(yy) * hy + Math.abs(zy) * hz;
  const ez: number = Math.abs(xz) * hx + Math.abs(yz) * hy + Math.abs(zz) * hz;

  if (
    ex >= 0 &&
    ex !== Infinity &&
    ey >= 0 &&
    ey !== Infinity &&
    ez >= 0 &&
    ez !== Infinity &&
    cx - cx === 0 &&
    cy - cy === 0 &&
    cz - cz === 0
  )
    return {
      min: { x: cx - ex, y: cy - ey, z: cz - ez },
      max: { x: cx + ex, y: cy + ey, z: cz + ez },
    };

  const centre: IAutoMovieVector3 = nonZeroCentre
    ? addVector3(translation, rotateVectorQuaternion(rotation, bc))
    : translation;
  return boundRotatedPhysicalBox(centre, rotation, box.half);
}

import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import { add as addVector3 } from "../vectors/vector3/add";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { ROTATED_PHYSICAL_BOX_AXIS_X } from "./ROTATED_PHYSICAL_BOX_AXIS_X";
import { ROTATED_PHYSICAL_BOX_AXIS_Y } from "./ROTATED_PHYSICAL_BOX_AXIS_Y";
import { ROTATED_PHYSICAL_BOX_AXIS_Z } from "./ROTATED_PHYSICAL_BOX_AXIS_Z";

/** Bound an oriented box by projecting its local half-extents onto world axes. */
export function boundRotatedPhysicalBox(
  center: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  half: IAutoMovieVector3,
): IAutoMoviePhysicalShapeBounds.IResult {
  const hx: number = half.x;
  const hy: number = half.y;
  const hz: number = half.z;
  const qx: number = rotation.x;
  const qy: number = rotation.y;
  const qz: number = rotation.z;
  const qw: number = rotation.w;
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
  if (ex < Infinity && ey < Infinity && ez < Infinity) {
    const cx: number = center.x;
    const cy: number = center.y;
    const cz: number = center.z;
    return {
      min: { x: cx - ex, y: cy - ey, z: cz - ez },
      max: { x: cx + ex, y: cy + ey, z: cz + ez },
    };
  }
  const x: IAutoMovieVector3 = rotateVectorQuaternion(
    rotation,
    ROTATED_PHYSICAL_BOX_AXIS_X,
  );
  const y: IAutoMovieVector3 = rotateVectorQuaternion(
    rotation,
    ROTATED_PHYSICAL_BOX_AXIS_Y,
  );
  const z: IAutoMovieVector3 = rotateVectorQuaternion(
    rotation,
    ROTATED_PHYSICAL_BOX_AXIS_Z,
  );
  const extent: IAutoMovieVector3 = {
    x: Math.abs(x.x) * hx + Math.abs(y.x) * hy + Math.abs(z.x) * hz,
    y: Math.abs(x.y) * hx + Math.abs(y.y) * hy + Math.abs(z.y) * hz,
    z: Math.abs(x.z) * hx + Math.abs(y.z) * hy + Math.abs(z.z) * hz,
  };
  return {
    min: subtractVector3(center, extent),
    max: addVector3(center, extent),
  };
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import { VECTOR_ROTATION_RESCALE } from "../rotation/VECTOR_ROTATION_RESCALE";
import { recoverVectorRotation } from "../rotation/recoverVectorRotation";

/**
 * Turn a direction by a placement.
 *
 * @param placed Seven numbers for each frame: its place, then its unit quaternion.
 * @param at First number of the frame.
 * @param way 1 out of the frame, -1 into it.
 */
export function turnPlaced(
  placed: Float64Array,
  at: number,
  way: 1 | -1,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
): void {
  const qx: number = way * placed[at + 3]!;
  const qy: number = way * placed[at + 4]!;
  const qz: number = way * placed[at + 5]!;
  const qw: number = placed[at + 6]!;
  // Above this range even a unit quaternion can overflow a doubled cross
  // product. The shared recovery keeps the displaced subnormal remainder.
  if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > Number.MAX_VALUE / VECTOR_ROTATION_RESCALE) {
    const recovered: IAutoMovieVector3 | null = recoverVectorRotation(
      { x: qx, y: qy, z: qz, w: qw }, { x, y, z },
    );
    if (recovered !== null) {
      out[0] = recovered.x;
      out[1] = recovered.y;
      out[2] = recovered.z;
      return;
    }
  }
  // Keep the packed reader's left-to-right rounding order.
  const tx: number = 2 * (qy * z - qz * y);
  const ty: number = 2 * (qz * x - qx * z);
  const tz: number = 2 * (qx * y - qy * x);
  out[0] = x + qw * tx + qy * tz - qz * ty;
  out[1] = y + qw * ty + qz * tx - qx * tz;
  out[2] = z + qw * tz + qx * ty - qy * tx;
}

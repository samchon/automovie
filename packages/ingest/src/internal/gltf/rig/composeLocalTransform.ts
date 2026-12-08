import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * Composes local TRS with fixed arithmetic order.
 *
 * Supply unit quaternions. Parent scale and child rotation can produce shear,
 * which the TRS result drops. Identical inputs produce bit-identical outputs
 * for source-rig comparisons.
 */
export function composeLocalTransform(
  parent: IAutoMovieTransform,
  child: IAutoMovieTransform,
): IAutoMovieTransform {
  const q: IAutoMovieTransform["rotation"] = parent.rotation;
  const vx: number = parent.scale.x * child.translation.x;
  const vy: number = parent.scale.y * child.translation.y;
  const vz: number = parent.scale.z * child.translation.z;
  // v' = v + w t + q x t with t = 2 (q x v), the unit-quaternion rotation.
  const tx: number = 2 * (q.y * vz - q.z * vy);
  const ty: number = 2 * (q.z * vx - q.x * vz);
  const tz: number = 2 * (q.x * vy - q.y * vx);
  const r: IAutoMovieTransform["rotation"] = child.rotation;
  return {
    translation: {
      x: parent.translation.x + (vx + q.w * tx + (q.y * tz - q.z * ty)),
      y: parent.translation.y + (vy + q.w * ty + (q.z * tx - q.x * tz)),
      z: parent.translation.z + (vz + q.w * tz + (q.x * ty - q.y * tx)),
    },
    rotation: {
      x: q.w * r.x + q.x * r.w + q.y * r.z - q.z * r.y,
      y: q.w * r.y - q.x * r.z + q.y * r.w + q.z * r.x,
      z: q.w * r.z + q.x * r.y - q.y * r.x + q.z * r.w,
      w: q.w * r.w - q.x * r.x - q.y * r.y - q.z * r.z,
    },
    scale: {
      x: parent.scale.x * child.scale.x,
      y: parent.scale.y * child.scale.y,
      z: parent.scale.z * child.scale.z,
    },
  };
}

import type { IAutoMovieQuaternion } from "@automovie/interface";

import { MIRROR_TOLERANCE } from "./MIRROR_TOLERANCE";

/** Whether quaternion `b` represents the sagittal reflection `(-qx, -qy, qz, qw)` of `a` (up to `±q`). */
export function isSagittalMirrorQuat(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  tol: number = MIRROR_TOLERANCE,
): boolean {
  const same: boolean =
    Math.abs(-a.x - b.x) <= tol &&
    Math.abs(-a.y - b.y) <= tol &&
    Math.abs(a.z - b.z) <= tol &&
    Math.abs(a.w - b.w) <= tol;
  if (same) return true;
  return (
    Math.abs(a.x - b.x) <= tol &&
    Math.abs(a.y - b.y) <= tol &&
    Math.abs(-a.z - b.z) <= tol &&
    Math.abs(-a.w - b.w) <= tol
  );
}

import type { IAutoMovieVector3 } from "@automovie/interface";

import { MIRROR_TOLERANCE } from "./MIRROR_TOLERANCE";

/** Whether `b` is the sagittal reflection `(x, y, -z)` of `a` in skin coordinates (forward, up, right). */
export function isSagittalMirrorVec(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  tol: number = MIRROR_TOLERANCE,
): boolean {
  return (
    Math.abs(a.x - b.x) <= tol &&
    Math.abs(a.y - b.y) <= tol &&
    Math.abs(a.z + b.z) <= tol
  );
}

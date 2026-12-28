import type { IAutoMovieVector3 } from "@automovie/interface";

import { MIRROR_TOLERANCE } from "./MIRROR_TOLERANCE";
import { isSagittalMirrorVec } from "./isSagittalMirrorVec";

/** Whether `b` matches the sagittal reflection of `a` up to sign (for unsigned axes). */
export function isSagittalMirrorDir(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  tol: number = MIRROR_TOLERANCE,
): boolean {
  return (
    isSagittalMirrorVec(a, b, tol) ||
    (Math.abs(a.x + b.x) <= tol &&
      Math.abs(a.y + b.y) <= tol &&
      Math.abs(a.z - b.z) <= tol)
  );
}

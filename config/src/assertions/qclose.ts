import { isSameRotation } from "#config/internal/comparison/isSameRotation";

/** Compare unit quaternion rotations up to sign with their absolute dot product. */
export function qclose(
  q: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
  e: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
  eps: number = 1e-6,
): boolean {
  return isSameRotation(q, e, eps);
}

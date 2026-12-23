import { isSameRotation } from "../internal/comparison/isSameRotation.ts";

/**
 * Compare the rotations of two unit quaternions by the angle between them, in
 * radians. A quaternion and its negative are the same rotation.
 */
export function qclose(
  q: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
  e: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
  eps: number = 1e-6,
): boolean {
  return isSameRotation(q, e, eps);
}

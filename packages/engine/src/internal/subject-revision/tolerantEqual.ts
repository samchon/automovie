import { isQuaternion } from "./isQuaternion";

/*
 * Structural equality with an absolute numeric tolerance. Two quaternion-shaped
 * records compare as rotations, so a sign flip is no change; arrays compare
 * element by element; records compare every key either side defines, ignoring
 * keys that are `undefined` on both.
 */
export function tolerantEqual(
  left: unknown,
  right: unknown,
  tolerance: number,
): boolean {
  if (typeof left === "number" && typeof right === "number")
    return Math.abs(left - right) <= tolerance;
  if (left === right) return true;
  if (
    left === null ||
    right === null ||
    left === undefined ||
    right === undefined
  )
    return false;
  if (isQuaternion(left) && isQuaternion(right)) {
    const leftLength: number = Math.hypot(left.x, left.y, left.z, left.w);
    const rightLength: number = Math.hypot(
      right.x,
      right.y,
      right.z,
      right.w,
    );
    if (leftLength === 0 || rightLength === 0)
      return (
        Math.abs(left.x - right.x) <= tolerance &&
        Math.abs(left.y - right.y) <= tolerance &&
        Math.abs(left.z - right.z) <= tolerance &&
        Math.abs(left.w - right.w) <= tolerance
      );
    const dot: number =
      (left.x * right.x +
        left.y * right.y +
        left.z * right.z +
        left.w * right.w) /
      (leftLength * rightLength);
    return 1 - Math.abs(dot) <= tolerance;
  }
  if (Array.isArray(left) && Array.isArray(right))
    return (
      left.length === right.length &&
      left.every((value: unknown, index: number): boolean =>
        tolerantEqual(value, right[index], tolerance),
      )
    );
  if (typeof left !== "object" || typeof right !== "object") return false;
  const leftRecord: Record<string, unknown> = left as Record<string, unknown>;
  const rightRecord: Record<string, unknown> = right as Record<string, unknown>;
  for (const key of new Set([
    ...Object.keys(leftRecord),
    ...Object.keys(rightRecord),
  ]))
    if (!tolerantEqual(leftRecord[key], rightRecord[key], tolerance))
      return false;
  return true;
}

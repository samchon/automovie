/** Share the staged transform's quaternion length tolerance. */
const UNIT_QUATERNION_EPSILON = 1e-6;

/** Enforce the joint length constraint beyond the per-coordinate light bounds. */
export function readLightQuaternionFault(value: readonly number[]): string | null {
  const length: number = Math.hypot(...value);
  return Math.abs(length - 1) <= UNIT_QUATERNION_EPSILON
    ? null
    : `must be a unit quaternion (length 1), but length was ${length}`;
}

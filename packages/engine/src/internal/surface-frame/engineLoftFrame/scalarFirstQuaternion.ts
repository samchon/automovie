/*
 * Store the logarithm's raw quaternion in scalar-first order.
 */
export function scalarFirstQuaternion(
  x: number,
  y: number,
  z: number,
  w: number,
): [number, number, number, number] {
  return [w, x, y, z];
}

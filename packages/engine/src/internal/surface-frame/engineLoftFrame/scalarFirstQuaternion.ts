/** Store the logarithm's raw quaternion scalar-first. */
export function scalarFirstQuaternion(
  x: number,
  y: number,
  z: number,
  w: number,
): [number, number, number, number] {
  return [w, x, y, z];
}

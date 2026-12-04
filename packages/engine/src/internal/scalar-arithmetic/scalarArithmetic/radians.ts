/**
 * Convert degrees to radians.
 *
 * Port of three.js `MathUtils.degToRad` (MIT, `src/math/MathUtils.js`).
 *
 * @param degrees The angle in degrees.
 * @returns The angle in radians.
 */
export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

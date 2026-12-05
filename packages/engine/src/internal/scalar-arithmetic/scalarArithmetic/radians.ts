/**
 * Convert degrees to radians.
 *
 * Port of three.js `MathUtils.degToRad` (MIT, `src/math/MathUtils.js`).
 */
export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Convert radians to degrees.
 *
 * Port of three.js `MathUtils.radToDeg` (MIT, `src/math/MathUtils.js`).
 */
export function degrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

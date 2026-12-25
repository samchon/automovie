/**
 * Convert radians to degrees.
 *
 * Port of three.js `MathUtils.radToDeg` (MIT, `src/math/MathUtils.js`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the conversion
 */
export function degrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

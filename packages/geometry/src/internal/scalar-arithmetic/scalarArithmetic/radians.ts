/**
 * Convert degrees to radians.
 *
 * Port of three.js `MathUtils.degToRad` (MIT, `src/math/MathUtils.js`).
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): the conversion
 */
export function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

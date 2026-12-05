import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Make the level unit direction of a heading in degrees.
 *
 * Inverse of {@link heading}: returns `(sin heading, 0, cos heading)`.
 *
 * Port of three.js `Vector3.setFromCylindricalCoords` at radius 1 and height 0
 * (MIT, `src/math/Vector3.js`).
 */
export function fromHeading(heading: number): IAutoMovieVector3 {
  const angle: number = (heading * Math.PI) / 180;
  return { x: Math.sin(angle), y: 0, z: Math.cos(angle) };
}

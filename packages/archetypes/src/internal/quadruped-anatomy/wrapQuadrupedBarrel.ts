import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import type { IQuadrupedBarrelWrap } from "./IQuadrupedBarrelWrap";

/**
 * A point a strap's centre passes round an elliptic section, a length outside
 * its surface along the outward normal.
 *
 * @param section The section: the lateral semi-axis, and the other one in its
 *   plane.
 * @param angle The ellipse's parametric angle, radians from the `+X` flank
 *   toward the second semi-axis.
 * @param by The offset outside the surface, metres.
 * @returns The point's lateral and second coordinates about the centre.
 */
export function wrapQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  angle: number,
  by: number,
): IQuadrupedBarrelWrap {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  const nx: number = section.halfDepth * c;
  const ny: number = section.halfWidth * s;
  const length: number = Math.hypot(nx, ny);
  return {
    across: section.halfWidth * c + (by * nx) / length,
    along: section.halfDepth * s + (by * ny) / length,
  };
}

import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/**
 * The section of a measured girth and width-to-depth ratio.
 *
 * Ramanujan's second approximation of an ellipse's perimeter is homogeneous
 * in the two semi-axes. A ratio therefore fixes the perimeter of the ellipse
 * with unit half-depth, and the girth divided by it is the half-depth. At the
 * equine ratio the approximation differs from the Gauss-Kummer series by
 * 3e-12 of the girth, far inside any measured girth.
 *
 * @param girth The heart girth, the section's perimeter, metres.
 * @param ratio Body width over body depth at the girth; 1 gives a circle.
 */
export function ofQuadrupedBarrel(
  girth: number,
  ratio: number,
): IQuadrupedBarrelSection {
  const h: number = ((ratio - 1) / (ratio + 1)) ** 2;
  const unit: number =
    Math.PI * (ratio + 1) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
  const halfDepth: number = girth / unit;
  return { halfWidth: ratio * halfDepth, halfDepth };
}

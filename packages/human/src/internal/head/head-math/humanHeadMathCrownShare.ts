/**
 * Share of a vault measure at a height: an ellipse over its centre's height,
 * continued under it by the parabola of the same curvature, so the share is C2
 * there, and held at a floor.
 */
export function humanHeadMathCrownShare(
  y: number,
  centre: number,
  top: number,
  floor: number = -Infinity,
): number {
  const u: number = (y - centre) / Math.max(1e-6, top);
  if (u >= 0) return Math.sqrt(Math.max(0, 1 - u * u));
  return Math.max(floor, 1 - (u * u) / 2);
}

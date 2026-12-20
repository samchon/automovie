/**
 * Cubic Hermite weight with zero slopes at 0 and 1. Used by Holden's
 * cross-fade and Bloss's curvature law. The caller owns any clipping.
 */
export function smoothstep(u: number): number {
  return u * u * (3 - 2 * u);
}

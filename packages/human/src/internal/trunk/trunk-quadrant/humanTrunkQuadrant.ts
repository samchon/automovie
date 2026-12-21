import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieScalarJet2 } from "@automovie/interface";

/**
 * The normalised quadrant `xi(zeta) = (1 - zeta^n)^(1/n)` with its first
 * and second derivatives in zeta.
 *
 * @param zeta Lateral share of the half width, clamped just inside [0, 1).
 * @param n Squareness.
 * @returns `[xi, d xi / d zeta, d2 xi / d zeta2]`.
 */
export function humanTrunkQuadrant(
  zeta: number,
  n: number,
): AutoMovieScalarJet2;
/** A chord needs just the ordinate, including at the clamped endpoints. */
export function humanTrunkQuadrant(zeta: number, n: number, order: 0): number;
export function humanTrunkQuadrant(
  zeta: number,
  n: number,
  order: 0 | 2 = 2,
): AutoMovieScalarJet2 | number {
  const z: number = Math.min(1 - 1e-9, Math.max(0, zeta));
  const u: number = 1 - AutoMovieGeometryMath.pow(z, n);
  const xi: number = AutoMovieGeometryMath.pow(u, 1 / n);
  if (order === 0) return xi;
  const d1: number = -(AutoMovieGeometryMath.pow(z, n - 1)) *
    AutoMovieGeometryMath.pow(u, 1 / n - 1);
  const d2: number = -(n -
    1) *
    AutoMovieGeometryMath.pow(z, n - 2) *
    AutoMovieGeometryMath.pow(u, 1 / n - 2);

  return [xi, d1, d2];
}

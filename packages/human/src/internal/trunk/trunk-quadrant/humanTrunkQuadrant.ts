import { AutoMovieCoreMath } from "@automovie/core";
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
): AutoMovieScalarJet2 {
  const z: number = Math.min(1 - 1e-9, Math.max(0, zeta));
  const u: number = 1 - AutoMovieCoreMath.pow(z, n);
  const xi: number = AutoMovieCoreMath.pow(u, 1 / n);
  const d1: number = -(AutoMovieCoreMath.pow(z, n - 1)) *
    AutoMovieCoreMath.pow(u, 1 / n - 1);
  const d2: number = -(n -
    1) *
    AutoMovieCoreMath.pow(z, n - 2) *
    AutoMovieCoreMath.pow(u, 1 / n - 2);

  return [xi, d1, d2];
}

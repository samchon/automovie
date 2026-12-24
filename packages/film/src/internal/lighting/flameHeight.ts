import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Mean luminous height in metres of a fire of `heatRelease` kilowatts over a
 * bed of `diameter` metres: `L = 0.235 Q^(2/5) − 1.02 D`.
 *
 * Heskestad, "Luminous heights of turbulent diffusion flames", Fire Safety
 * Journal 5(2), 1983, 103–108. Not positive for a weak fire on a wide bed,
 * which has no flame of one piece.
 *
 * Heskestad writes the first term over `Q* ∝ g^(−1/2)`, so `gravity`, a multiple
 * of standard gravity, enters it by the power −1/5.
 */
export function flameHeight(
  heatRelease: number,
  diameter: number,
  gravity: number = 1,
): number {
  return 0.235 * AutoMovieGeometryMath.pow(gravity, -0.2) * AutoMovieGeometryMath.pow(heatRelease, 0.4) -
    1.02 * diameter;
}

import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Mean luminous height in metres of a fire of `heatRelease` kilowatts over a
 * bed of `diameter` metres: `L = 0.235 Q^(2/5) − 1.02 D`.
 *
 * Heskestad, "Luminous heights of turbulent diffusion flames", Fire Safety
 * Journal 5(2), 1983, 103–108. Not positive for a weak fire on a wide bed,
 * which has no flame of one piece.
 */
export function flameHeight(heatRelease: number, diameter: number): number {
  return 0.235 * AutoMovieGeometryMath.pow(heatRelease, 0.4) - 1.02 * diameter;
}

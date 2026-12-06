import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

/**
 * Tolerance of a seam that is copied, not approximated, at a length scale:
 * a billionth of the scale for the gap, a billionth of a radian for the
 * angle and a billionth over the scale for the curvature. Copying runs a
 * few dozen double operations, so rounding stays near 1e-14 of the scale;
 * the limits sit five orders above it and far below any modelled feature.
 *
 * @param scale Length of the piece, mm.
 */
export function humanSeamExact(
  scale: number,
): IAutoMovieHumanSeamConstruction.ITolerance {
  return { gap: 1e-9 * scale, angle: 1e-9, curvature: 1e-9 / scale };
}

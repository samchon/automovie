import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Rounding share for the products and sums of one cubic evaluation. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -44);

/** The solve's tolerance plus its rounding allowance in the coordinate or rate unit. */
export function cubicAllowance(
  coefficients: Float64Array,
  seconds: number,
  tolerance: number,
): number {
  let size = 0;
  let scale = 1;
  for (let i = coefficients.length - 1; i >= 0; --i) {
    const term = Math.abs(coefficients[i]!);
    const next = size * seconds + term * scale;
    // A sum of magnitudes can overflow even when every played value fits.
    if (next === Infinity && scale === 1) {
      scale = ROUNDING;
      size = size * scale * seconds + term * scale;
    } else size = next;
  }
  return tolerance + (scale === 1 ? size * ROUNDING : size);
}

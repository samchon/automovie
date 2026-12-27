import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Rounding share for the products and sums of one cubic evaluation. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -44);

/** The solve's tolerance plus its rounding allowance in the coordinate or rate unit. */
export function cubicAllowance(
  coefficients: Float64Array,
  seconds: number,
  tolerance: number,
): number {
  const size: number = coefficients.reduceRight(
    (sum: number, one: number): number => sum * seconds + Math.abs(one),
    0,
  );
  return tolerance + size * ROUNDING;
}

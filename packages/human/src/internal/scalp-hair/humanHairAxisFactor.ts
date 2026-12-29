import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * One axis of the outer-hair weight. A zero marks an unused grid plane.
 *
 * The caller admits at most 11³ cells. For cell <= 15 mm the distance test
 * bounds each exponent by sqrt(15² + 45²) / 5 < 10. The same rounded dot
 * products enter both forms. The two additions and four divisions differ by
 * < 2e-14 in the exponent (binary64 unit roundoff 2^-53). Allowing even
 * four ulps per exponential and the two products keeps the relative weight
 * change below 1e-13. The weights are positive. Summing at most 1331 terms
 * costs < 1.5e-13 times their absolute sum per path. For the signed numerator
 * that sum is at most 0.015 times total weight. Thus the two weighted means
 * differ by < 2e-14 m, including division. Clamping cannot enlarge the error.
 */
export function humanHairAxisFactor(table: Float64Array, plane: number, projection: number, outer: number): number {
  return table[plane]! || (table[plane] = AutoMovieGeometryMath.exp(projection / outer));
}

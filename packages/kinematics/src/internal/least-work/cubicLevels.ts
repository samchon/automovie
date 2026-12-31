import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryExactPolynomialsOperations,
} from "@automovie/geometry";

/**
 * Ordered interior offsets for a consumer that needs a knot of the curve.
 *
 * Choose the adjacent local second with the smaller playback residual.
 * Continuous admission uses the full brackets and signs instead.
 */
export function cubicLevels(
  coefficients: Float64Array,
  seconds: number,
  level: number,
  offset: number = 0,
  order: 0 | 1 = 0,
): number[] {
  const { interior } = AutoMovieGeometryExactPolynomialsOperations.encloseCubicLevel(coefficients, seconds, level, offset, order);
  const found: number[] = [];
  const atValue = order === 0 ? AutoMovieGeometryCubicPieceOperations.cubicValue : AutoMovieGeometryCubicPieceOperations.cubicRate;
  const residual = (time: number): number =>
    Math.abs(atValue(coefficients, offset, time) - level);
  for (const { start, end } of interior) {
    const at: number = start === end || end === seconds ||
      (start > 0 && residual(start) <= residual(end)) ? start : end;
    if (at > 0 && at < seconds && at !== found.at(-1)) found.push(at);
  }
  return found;
}

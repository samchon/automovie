import {
  AutoMovieGeometryCubicPieceOperations,
  type AutoMovieGeometryOutwardIntervalOperations,
} from "@automovie/geometry";

/**
 * The exact range of a cubic over its span, or of its first or second rate, widened by
 * how far the true value can be from it.
 *
 * @param controls Its four control values.
 * @param seconds Length of the span.
 */
export function cubicControlRange(
  controls: readonly number[],
  seconds: number,
  order: 0 | 1 | 2,
  error: number,
): AutoMovieGeometryOutwardIntervalOperations.IOutwardInterval {
  const [a, b, c, d] = controls;
  const cubic: Float64Array = Float64Array.of(
    a!,
    3 * (b! - a!),
    3 * (c! - 2 * b! + a!),
    d! - a! + 3 * (b! - c!),
  );
  const range: AutoMovieGeometryCubicPieceOperations.ICubicRange =
    AutoMovieGeometryCubicPieceOperations.cubicRange(cubic, 0, 0, 1, order);
  const unit: number = order === 0
    ? 1
    : order === 1
      ? seconds
      : seconds * seconds;
  return [range.least / unit - error, range.greatest / unit + error];
}

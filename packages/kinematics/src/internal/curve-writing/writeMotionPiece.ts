import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

/**
 * Subtracting endpoints this close can lose at least half the significant bits. A cubic divides
 * the lost ones by its squared seconds, so half of them are gone in a piece this short as well,
 * whatever the size of its endpoints.
 */
const CANCELLATION: number = Math.sqrt(Number.EPSILON);

/**
 * Write a cubic from two positions and rates, using the interior rate when the
 * rounded positions no longer determine a reliable secant. Integrating the
 * velocity recovers the same cubic if the samples are exact. Positions that
 * differ from this path by more than `precision` are a jump and are kept.
 *
 * @param middle Seconds from the start to the rounded sample instant.
 * @param rate Its rate, read lazily when the endpoints may cancel.
 * @param precision Maximum endpoint discrepancy from rounding, in position units.
 */
export function writeMotionPiece(
  out: Float64Array,
  offset: number,
  seconds: number,
  from: number,
  fromRate: number,
  to: number,
  toRate: number,
  middle: number,
  rate: number | (() => number),
  precision: number,
): void {
  const distance: number = to - from;
  if (
    (fromRate !== 0 || toRate !== 0 || distance !== 0) &&
    (seconds * seconds <= CANCELLATION ||
      Math.abs(distance) <= CANCELLATION * Math.max(Math.abs(from), Math.abs(to)))
  ) {
    // On 0 ≤ u ≤ 1 the velocity is fromRate + change u + bend u (1 - u).
    // Without an interior instant only the two endpoint rates are available.
    const change: number = toRate - fromRate;
    const u: number = middle / seconds;
    const bend: number = u > 0 && u < 1
      ? ((typeof rate === "number" ? rate : rate()) - fromRate - change * u) / (u * (1 - u))
      : 0;
    const travel: number = seconds * ((fromRate + toRate) / 2 + bend / 6);
    if (
      (fromRate !== 0 || toRate !== 0 || bend !== 0) &&
      Math.abs(travel - distance) <= precision &&
      Math.abs(from + travel - to) <= precision
    ) {
      out[offset] = from;
      out[offset + 1] = fromRate;
      out[offset + 2] = (change + bend) / (2 * seconds);
      out[offset + 3] = bend === 0 ? 0 : -bend / (3 * seconds) / seconds;
      return;
    }
  }
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
    out,
    offset,
    seconds,
    from,
    fromRate,
    to,
    toRate,
  );
}

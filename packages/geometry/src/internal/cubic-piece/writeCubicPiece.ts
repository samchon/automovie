/**
 * Write the cubic that has the given values and rates at both ends of a piece.
 *
 * The four coefficients go to `out[offset]` and behind it, lowest order first, in
 * seconds since the begin of the piece. Of all curves with these ends it has the
 * least integral of the squared acceleration.
 *
 * @param seconds Length of the piece, above 0.
 */
export function writeCubicPiece(
  out: Float64Array,
  offset: number,
  seconds: number,
  from: number,
  fromRate: number,
  to: number,
  toRate: number,
): void {
  const slope: number = (to - from) / seconds;
  out[offset] = from;
  out[offset + 1] = fromRate;
  out[offset + 2] = (3 * slope - 2 * fromRate - toRate) / seconds;
  out[offset + 3] = (fromRate + toRate - 2 * slope) / (seconds * seconds);
}

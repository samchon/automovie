import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";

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
  const change: number = to - from;
  out[offset] = from;
  out[offset + 1] = fromRate;
  if (change === 0 && fromRate === 0 && toRate === 0 && seconds > 0) {
    // Positive factors and divisors preserve the signs of these zeros.
    // Keep the additions and subtractions in their original order.
    out[offset + 2] = change - fromRate - toRate;
    out[offset + 3] = fromRate + toRate - change;
    return;
  }
  const slope: number = change / seconds;
  out[offset + 2] = (3 * slope - 2 * fromRate - toRate) / seconds;
  const numerator: number = fromRate + toRate - 2 * slope;
  const square: number = seconds * seconds;
  // Avoid losing a representable coefficient to rounding the divisor first.
  out[offset + 3] =
    square < MINIMUM_NORMAL_BINARY64 || overflowsBinary64(square)
      ? numerator / seconds / seconds
      : numerator / square;
}

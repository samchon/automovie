import { MINIMUM_NORMAL_BINARY64 } from "../../binary64/MINIMUM_NORMAL_BINARY64";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";

/** Compose second derivatives, retaining finite cancellation across products. */
export function composeCurvature(
  curvature: number,
  rate: number,
  slope: number,
  acceleration: number,
  square?: number,
): number {
  // Reject an upstream derivative overflow before multiplying by a zero slope.
  if (Math.max(Math.abs(curvature), Math.abs(rate), Math.abs(slope), Math.abs(acceleration)) === Infinity)
    return Infinity;
  const bent: number =
    square !== undefined && square >= MINIMUM_NORMAL_BINARY64 && square < Infinity
      ? curvature * square
      : curvature * slope * slope;
  const drift: number = rate * acceleration;
  const scale: number = Math.max(Math.abs(bent), Math.abs(drift));
  if (scale < Infinity) {
    const sum: number = bent + drift;
    if (
      Math.abs(sum) < Infinity &&
      Math.abs(sum) >= scale / 2 &&
      (scale >= MINIMUM_NORMAL_BINARY64 ||
        ((curvature === 0 || slope === 0) && (rate === 0 || acceleration === 0)))
    )
      return sum;
  }
  // The first product has three factors. Lift the second to the same grid
  // with an exact unit so opposite overflowing terms cancel before rounding.
  const grid: bigint[] = finiteBinary64Grid([curvature, rate, slope, acceleration, 1]);
  const unit: bigint = grid[4]!;
  return roundMotionKeyFraction({
    numerator: grid[0]! * grid[2]! * grid[2]! + grid[1]! * grid[3]! * unit,
    denominator: unit * unit * unit,
  });
}

import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Step to the exact adjacent binary64 number, including at binade boundaries.
 *
 * Rump, Zimmermann, Boldo and Melquiond (2009), algorithm 2 and theorem 2.3.
 * Its middle range rescales by 2^53 before the perturbation to avoid
 * underflow. Infinity handling keeps the enclosure endpoints ordered.
 * https://www.tuhh.de/ti3/paper/rump/RuZiBoMe08.pdf
 */
export function readGjkAdjacentDouble(value: number, upper: boolean): number {
  const unit: number = powBinary64(2, -53) * (1 + Number.EPSILON);
  const signedUnit: number = upper ? unit : -unit;
  const magnitude: number = Math.abs(value);
  if (magnitude >= powBinary64(2, -969) && magnitude < Infinity)
    return value + signedUnit * magnitude;
  if (magnitude < powBinary64(2, -1021)) {
    if (value === -Number.MIN_VALUE && upper) return -0;
    return value + (upper ? Number.MIN_VALUE : -Number.MIN_VALUE);
  }
  if (magnitude < Infinity) {
    const scaled: number = value * powBinary64(2, 53);
    return (scaled + signedUnit * Math.abs(scaled)) * powBinary64(2, -53);
  }
  return upper
    ? value === -Infinity
      ? -Number.MAX_VALUE
      : Infinity
    : value === Infinity
      ? Number.MAX_VALUE
      : -Infinity;
}

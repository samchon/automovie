import { powBinary64 } from "../../binary64/binary64Operations";

const UP_SCALE: number = powBinary64(2, 53);
const NORMAL_THRESHOLD: number = powBinary64(2, -969);
const SUBNORMAL_THRESHOLD: number = powBinary64(2, -1021);
const ROUND_OFF: number = powBinary64(2, -53);
const UNIT: number = ROUND_OFF * (1 + Number.EPSILON);

/**
 * Step to the exact adjacent binary64 number, including at binade boundaries.
 *
 * Rump, Zimmermann, Boldo and Melquiond (2009), algorithm 2 and theorem 2.3.
 * Its middle range rescales by 2^53 before the perturbation to avoid
 * underflow. Infinity handling keeps the enclosure endpoints ordered.
 * https://www.tuhh.de/ti3/paper/rump/RuZiBoMe08.pdf
 */
export function readGjkAdjacentDouble(value: number, upper: boolean): number {
  const signedUnit: number = upper ? UNIT : -UNIT;
  const magnitude: number = Math.abs(value);
  if (magnitude >= NORMAL_THRESHOLD && magnitude < Infinity)
    return value + signedUnit * magnitude;
  if (magnitude < SUBNORMAL_THRESHOLD) {
    if (value === -Number.MIN_VALUE && upper) return -0;
    return value + (upper ? Number.MIN_VALUE : -Number.MIN_VALUE);
  }
  if (magnitude < Infinity) {
    const scaled: number = value * UP_SCALE;
    return (scaled + signedUnit * Math.abs(scaled)) * ROUND_OFF;
  }
  return upper
    ? value === -Infinity
      ? -Number.MAX_VALUE
      : Infinity
    : value === Infinity
      ? Number.MAX_VALUE
      : -Infinity;
}

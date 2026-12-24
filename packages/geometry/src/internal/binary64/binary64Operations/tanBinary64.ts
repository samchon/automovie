import { reduceAngle } from "./reduceAngle";
import { tangentNearZero } from "./tangentNearZero";

const REMAINDER: Float64Array = new Float64Array(2);

/**
 * Evaluate the tangent of an angle identically on every IEEE 754 binary64 host.
 *
 * ECMAScript leaves `Math.tan` to each host, and hosts differ in its last bit.
 * This ports V8 13.6.233.17 `tan` (fdlibm `s_tan.c`), using only binary64 arithmetic
 * and 32-bit IEEE word access. The error is below one unit in the last place for every
 * finite angle.
 *
 * @param x Angle in radians.
 * @returns The tangent, or NaN for an infinite angle.
 */
export function tanBinary64(x: number): number {
  if (!(Math.abs(x) < Infinity)) return NaN;
  const turn: number = reduceAngle(x, REMAINDER);
  return tangentNearZero(REMAINDER[0]!, REMAINDER[1]!, turn % 2 === 1);
}

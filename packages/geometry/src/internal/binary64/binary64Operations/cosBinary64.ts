import { cosineNearZero } from "./cosineNearZero";
import { reduceAngle } from "./reduceAngle";
import { sineNearZero } from "./sineNearZero";

const REMAINDER: Float64Array = new Float64Array(2);

/**
 * Evaluate the cosine of an angle identically on every IEEE 754 binary64 host.
 *
 * ECMAScript leaves `Math.cos` to each host, and hosts differ in its last bit.
 * This ports V8 13.6.233.17 `fdlibm_cos` (fdlibm `s_cos.c`), using only binary64
 * arithmetic and 32-bit IEEE word access. The error is below one unit in the last
 * place for every finite angle.
 *
 * @param x Angle in radians.
 * @returns The cosine, or NaN for an infinite angle.
 */
export function cosBinary64(x: number): number {
  if (!(Math.abs(x) < Infinity)) return NaN;
  const turn: number = reduceAngle(x, REMAINDER);
  const rest: number = REMAINDER[0]!;
  const tail: number = REMAINDER[1]!;
  switch (turn) {
    case 0:
      return cosineNearZero(rest, tail);
    case 1:
      return -sineNearZero(rest, tail);
    case 2:
      return -cosineNearZero(rest, tail);
    default:
      return sineNearZero(rest, tail);
  }
}

import { evaluate } from "./evaluate";
import { derivative } from "./derivative";
import { type IMotionKeyFraction } from "../motionKeyFraction";

/**
 * Return the sign of a polynomial at a fraction.
 *
 * With `side`, a zero value takes the sign just to that side, from the first
 * nonzero derivative.
 */
export function signAt(p: readonly bigint[], x: IMotionKeyFraction, side?: -1 | 1): number {
  let row: readonly bigint[] = p;
  let sign: number = 1;
  while (row.length !== 0) {
    const value: bigint = evaluate(row, x);
    if (value !== 0n) return value > 0n ? sign : -sign;
    if (side === undefined) break;
    row = derivative(row);
    sign *= side;
  }
  return 0;
}

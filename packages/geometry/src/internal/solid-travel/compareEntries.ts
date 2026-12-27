import {
  MOTION_KEY_ZERO,
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  multiplyMotionKeyFractions as multiply,
  scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITravelEntry } from "./ITravelEntry";

/** Compare two infima. Overlapping uncertified brackets have no known order. */
export function compareEntries(a: ITravelEntry, b: ITravelEntry): number | null {
  if (a.high < b.low) return -1;
  if (b.high < a.low) return 1;
  // A strict witness at the upper end of a nontrivial bracket has
  // an open neighbourhood on its left. A shared endpoint is ordered.
  if (a.high === b.low && a.low < a.high && !a.unresolved && a.time === a.high) return -1;
  if (b.high === a.low && b.low < b.high && !b.unresolved && b.time === b.high) return 1;
  if ((a.low !== a.high && !a.centre) || (b.low !== b.high && !b.centre))
    return null;
  const delta: IMotionKeyFraction = subtract(a.centre ?? fraction(a.low), b.centre ?? fraction(b.low));
  const left: IMotionKeyFraction = a.square ?? MOTION_KEY_ZERO;
  const right: IMotionKeyFraction = b.square ?? MOTION_KEY_ZERO;
  if (delta.numerator === 0n) return compare(right, left);
  if (delta.numerator < 0n) {
    const reversed: number | null = compareEntries(b, a);
    return reversed === null ? null : -reversed;
  }
  // Compare d + sqrt(right) with sqrt(left). Both sides are positive or zero.
  const d2: IMotionKeyFraction = multiply(delta, delta);
  const rest: IMotionKeyFraction = subtract(left, add(d2, right));
  if (rest.numerator < 0n) return 1;
  return compare(scale(multiply(d2, right), 4n), multiply(rest, rest));
}

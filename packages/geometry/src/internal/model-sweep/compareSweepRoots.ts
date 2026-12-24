import { compareMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";

export function compareSweepRoots(a: ISweepRoot, b: ISweepRoot): number {
  if (a.exact && b.exact) return compareMotionKeyFractions(a.exact, b.exact);
  if (a.low === b.low && a.high === b.high &&
    (a.low === a.high ||
      (a.equation !== undefined &&
      a.equation === b.equation))) return 0;
  if (a.high <= b.low) return -1;
  if (b.high <= a.low) return 1;
  const left = a.exact ? [a.exact, a.exact] as const : a.refined;
  const right = b.exact ? [b.exact, b.exact] as const : b.refined;
  if (left && right) {
    if (compareMotionKeyFractions(left[1], right[0]) < 0) return -1;
    if (compareMotionKeyFractions(right[1], left[0]) < 0) return 1;
  }
  throw new RangeError(`Cannot order contact roots in [${a.low}, ${a.high}]`);
}

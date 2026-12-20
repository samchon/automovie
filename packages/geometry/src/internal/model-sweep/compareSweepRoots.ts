import { compareMotionKeyFractions } from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";

export function compareSweepRoots(a: ISweepRoot, b: ISweepRoot): number {
  if (a.exact && b.exact) return compareMotionKeyFractions(a.exact, b.exact);
  if (a.low === b.low && a.high === b.high &&
    (a.low === a.high || (a.equation !== undefined && a.equation === b.equation))) return 0;
  if (a.high <= b.low) return -1;
  if (b.high <= a.low) return 1;
  throw new RangeError(`Cannot order contact roots in [${a.low}, ${a.high}]`);
}

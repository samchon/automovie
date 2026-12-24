import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";

export function sweepFraction(root: ISweepRoot): number {
  if (root.exact) return roundMotionKeyFraction(root.exact);
  const low: number = root.refined
    ? roundMotionKeyFraction(root.refined[0])
    : root.low;
  const high: number = root.refined
    ? roundMotionKeyFraction(root.refined[1])
    : root.high;
  if (low !== high)
    throw new RangeError(`Unresolved contact phase in [${root.low}, ${root.high}]`);
  return low;
}

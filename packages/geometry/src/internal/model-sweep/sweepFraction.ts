import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { ISweepRoot } from "./ISweepRoot";

export function sweepFraction(root: ISweepRoot): number {
  return root.exact ? roundMotionKeyFraction(root.exact) : root.low + (root.high - root.low) / 2;
}

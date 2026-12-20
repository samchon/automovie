import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

// A point or a single root strictly between adjacent binary64 parameters.
export interface ISweepRoot {
  readonly low: number;
  readonly high: number;
  readonly equation?: string;
  readonly exact?: IMotionKeyFraction;
}

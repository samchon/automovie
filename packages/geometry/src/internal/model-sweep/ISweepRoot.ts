import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

// A certified boundary, with tighter rational bounds for phase conversion.
export interface ISweepRoot {
  readonly low: number;
  readonly high: number;
  readonly equation?: string;
  readonly exact?: IMotionKeyFraction;
  readonly refined?: readonly [IMotionKeyFraction, IMotionKeyFraction];
}

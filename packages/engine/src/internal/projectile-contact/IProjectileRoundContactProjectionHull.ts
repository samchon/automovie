import { type IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

export interface IProjectileRoundContactProjectionHull {
  readonly low: IMotionKeyFraction;
  readonly high: IMotionKeyFraction;
}

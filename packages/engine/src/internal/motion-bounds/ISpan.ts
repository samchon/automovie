import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

export interface ISpan {
  readonly start: IMotionKeyFraction;
  readonly speed: IMotionKeyFraction;
  readonly prefix: IMotionKeyFraction;
  readonly endPrefix: IMotionKeyFraction;
}

import type { IMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";

/** A cubic Hermite segment's rate as the quadratic `a u² + b u + c` per span. */
export interface IHermiteRate {
  readonly a: IMotionKeyFraction;
  readonly b: IMotionKeyFraction;
  readonly c: IMotionKeyFraction;
}

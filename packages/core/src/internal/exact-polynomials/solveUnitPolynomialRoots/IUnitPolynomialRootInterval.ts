import { type IMotionKeyFraction } from "../motionKeyFraction";

/** A closed rational interval that encloses polynomial roots. */
export interface IUnitPolynomialRootInterval {
  readonly low: IMotionKeyFraction;
  readonly high: IMotionKeyFraction;
}

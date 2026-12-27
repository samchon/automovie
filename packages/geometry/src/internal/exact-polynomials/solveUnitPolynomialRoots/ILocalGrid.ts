import type { IMotionKeyFraction } from "../motionKeyFraction";

/** Local time mapping for a polynomial defined on the unit interval. */
export interface ILocalGrid {
  readonly duration: number;
  readonly fraction: (time: number) => IMotionKeyFraction;
}

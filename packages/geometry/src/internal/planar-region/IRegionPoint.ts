import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

/** One exact point of the plane with a key that equal points share. */
export interface IRegionPoint {
  x: IMotionKeyFraction;
  y: IMotionKeyFraction;
  key: string;
}

import { type IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

/** Exact coordinates of a point or a vector for a plane projection. */
export interface IFirstProjectilePlaneContactPlaneVector {
  readonly x: IMotionKeyFraction;
  readonly y: IMotionKeyFraction;
  readonly z: IMotionKeyFraction;
}

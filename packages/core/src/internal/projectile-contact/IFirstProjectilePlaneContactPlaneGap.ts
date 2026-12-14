import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

/** Signed distance polynomial to the plane, offset by the sphere radius. */
export interface IFirstProjectilePlaneContactPlaneGap {
  readonly quadratic: IMotionKeyFraction;
  readonly linear: IMotionKeyFraction;
  readonly constant: IMotionKeyFraction;
  height(point: Readonly<IAutoMovieVector3>): IMotionKeyFraction;
}

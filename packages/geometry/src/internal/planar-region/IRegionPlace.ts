import type { IAutoMovieVector2 } from "@automovie/interface";

import type { IMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";

/** One exact point of the plane, and the numbers nearest to its coordinates. */
export interface IRegionPlace {
  x: IMotionKeyFraction;
  y: IMotionKeyFraction;
  /** Rounded coordinates. They decide wherever the rounding cannot. */
  near: IAutoMovieVector2;
}

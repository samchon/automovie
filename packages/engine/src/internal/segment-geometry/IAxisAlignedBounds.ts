import type { IAutoMovieVector3 } from "@automovie/interface";

/** Inclusive box corners on the clipped axes. */
export interface IAxisAlignedBounds<Axis extends keyof IAutoMovieVector3> {
  min: Readonly<Record<Axis, number>>;
  max: Readonly<Record<Axis, number>>;
}

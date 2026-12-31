import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A box over some seconds. */
export interface IBoxed extends IAutoMovieMotionInterval {
  /** Least and greatest x, y, z. */
  readonly box: readonly number[];
}

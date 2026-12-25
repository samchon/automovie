import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A root or coordinate that something decides, so that no correction may move it. */
export interface IPlacedUnknown {
  /** Its number among the roots and coordinates of all bodies. */
  readonly unknown: number;

  /** Seconds in which it is decided. */
  readonly interval: IAutoMovieMotionInterval;

  /** Relation that carries this root whole, when a holding relation alone decides it. */
  readonly holder?: number;
}

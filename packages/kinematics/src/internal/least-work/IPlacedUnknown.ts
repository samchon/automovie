import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** A root or coordinate that something decides, so that no correction may move it. */
export interface IPlacedUnknown {
  /** Its number among the roots and coordinates of all bodies. */
  readonly unknown: number;

  /** Seconds in which it is decided. */
  readonly interval: IAutoMovieMotionInterval;

  /** A lock may take its value from a correction arriving at the opening. */
  readonly afterStart?: true;

  /** Relation that carries this root whole, when a holding relation alone decides it. */
  readonly holder?: number;
}

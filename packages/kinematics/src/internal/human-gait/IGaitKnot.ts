import type { IAutoMovieVector3 } from "@automovie/interface";

/** A station of a moving reference; both values run evenly between knots. */
export interface IGaitKnot {
  /** Seconds from the plan's start, which it may precede. */
  second: number;

  /** A floor point, metres. */
  position: IAutoMovieVector3;

  /** Degrees about +Y from +Z, unwrapped along the path. */
  heading: number;
}

import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** Seconds in which one body moves otherwise than before. */
export interface IBodyChanges {
  /** Those of its root. */
  readonly root: readonly IAutoMovieMotionInterval[];

  /** Those of each coordinate. */
  readonly coordinates: readonly (readonly IAutoMovieMotionInterval[])[];
}

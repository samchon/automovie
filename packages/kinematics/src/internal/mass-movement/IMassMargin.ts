import type { IAutoMovieVector3 } from "@automovie/interface";

/** A load that contacts give together with everything around it up to a known size. */
export interface IMassMargin {
  /** World point through which the load acts, so that it has no moment about it. */
  readonly at: IAutoMovieVector3;

  /** Straight against the weight, newtons. */
  readonly force: IAutoMovieVector3;

  /** By how much the force may be another one in any direction, newtons. */
  readonly push: number;

  /** By how much the moment about `at` may be another one at the same time, newton metres. */
  readonly turn: number;

  /** Reserve that all these loads have, metres. Never negative. */
  readonly reserve: number;
}

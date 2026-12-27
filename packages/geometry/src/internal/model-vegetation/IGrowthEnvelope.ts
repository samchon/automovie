import type { IAutoMovieVector3 } from "@automovie/interface";

/** The closed form that a growth is trimmed to. */
export interface IGrowthEnvelope {
  /** Whether a point lies in the form or on its surface. */
  readonly contains: (point: IAutoMovieVector3) => boolean;

  /**
   * The share of a straight section at which it leaves the form, 0 where it begins
   * outside, or null where it ends inside.
   */
  readonly exit: (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ) => number | null;
}

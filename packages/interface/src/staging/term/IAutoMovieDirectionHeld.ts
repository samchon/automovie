import type { IAutoMovieStagingScalar } from "./IAutoMovieStagingScalar";

/** Held at a stated value, which may change over time. */
export interface IAutoMovieDirectionHeld {
  /** The variant. */
  readonly type: "held";

  /** Metres or degrees. */
  readonly value: IAutoMovieStagingScalar;
}

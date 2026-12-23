import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";

/** A swing after a moment that dies away, such as an overshoot. */
export interface IAutoMovieStagingAdditionDecay {
  /** The variant. */
  readonly type: "decay";

  /** When it starts. */
  readonly from: IAutoMovieInstantReference;

  /**
   * Hertz without damping.
   *
   * @exclusiveMinimum 0
   */
  readonly frequency: number;

  /**
   * Damping ratio. Below 1 it swings, from 1 on it only returns.
   *
   * @exclusiveMinimum 0
   */
  readonly damping: number;

  /**
   * What it starts with: a displacement of 1, a speed of 1 per second, or the
   * speed that the target has at that moment and then loses.
   */
  readonly start: "displacement" | "speed" | "motion";
}

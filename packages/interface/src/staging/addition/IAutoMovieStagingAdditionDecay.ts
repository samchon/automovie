import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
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
  readonly frequency: IAutoMovieStagingNumber;

  /**
   * Damping ratio. Below 1 it swings, from 1 on it only returns.
   *
   * @exclusiveMinimum 0
   */
  readonly damping: IAutoMovieStagingNumber;

  /**
   * What it starts with: a displacement of 1, a speed of 1 per second, or the
   * speed that the target has just before that moment and then loses. The speed of a
   * frame is the one that it has as seen from the frame whose axes state the direction.
   */
  readonly start: "displacement" | "speed" | "motion";
}

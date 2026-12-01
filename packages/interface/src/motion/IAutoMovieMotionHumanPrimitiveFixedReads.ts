import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";

/**
 * The same channels read at every second.
 *
 * @todo Delete once every command returns
 *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while the
 *   motion plays.
 */
export interface IAutoMovieMotionHumanPrimitiveFixedReads {
  /** Discriminant of a fixed channel set. */
  readonly type: "fixed";

  /** The channels every write reads. */
  readonly channels: readonly AutoMovieMotionHumanChannel[];

  /** Never present: a fixed set is not sampled. */
  readonly sample?: never;
}

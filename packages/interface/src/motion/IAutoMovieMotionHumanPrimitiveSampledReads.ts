import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionHumanPrimitiveReadChannels } from "./IAutoMovieMotionHumanPrimitiveReadChannels";

/**
 * Channels read that vary with the written second.
 *
 * @todo Delete once every command returns
 *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while the
 *   motion plays.
 */
export type IAutoMovieMotionHumanPrimitiveSampledReads =
  | IAutoMovieMotionHumanPrimitiveDynamicReads
  | IAutoMovieMotionHumanPrimitiveSelectedReads;

/** An arbitrary time-local demand. */
interface IAutoMovieMotionHumanPrimitiveDynamicReads {
  /** Discriminant of a sampled channel set. */
  readonly type: "sampled";

  /** Names the channels read at each written second. */
  readonly sample: IAutoMovieMotionHumanPrimitiveReadChannels;

  readonly options?: never;

  /** Never present: a sampled set lists no fixed channels. */
  readonly channels?: never;
}

/** Demand selected at a second from channel sets already known to the writer. */
interface IAutoMovieMotionHumanPrimitiveSelectedReads {
  readonly type: "sampled";

  /** The channel sets in the order returned by `select`. */
  readonly options: readonly (readonly AutoMovieMotionHumanChannel[])[];

  /** The place of the required set for the written second. */
  readonly select: (t: number) => number;

  readonly channels?: never;
}

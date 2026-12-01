import type { IAutoMovieMotionHumanPrimitiveReadChannels } from "./IAutoMovieMotionHumanPrimitiveReadChannels";

/** Channels read that vary with the written second. */
export interface IAutoMovieMotionHumanPrimitiveSampledReads {
  /** Discriminant of a sampled channel set. */
  readonly type: "sampled";

  /** Names the channels read at each written second. */
  readonly sample: IAutoMovieMotionHumanPrimitiveReadChannels;

  /** Never present: a sampled set lists no fixed channels. */
  readonly channels?: never;
}

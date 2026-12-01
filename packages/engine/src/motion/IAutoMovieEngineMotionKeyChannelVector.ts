import type { AutoMovieEngineMotionKeyCurve } from "./AutoMovieEngineMotionKeyCurve";

/** A vector channel on shared key times. */
export interface IAutoMovieEngineMotionKeyChannelVector {
  /** Selects a vector channel. */
  type: "vector";

  /** One key per shared time, its `time` equal to that time. */
  keys: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[];
}

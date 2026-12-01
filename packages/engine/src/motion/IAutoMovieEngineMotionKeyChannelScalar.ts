import type { AutoMovieEngineMotionKeyCurve } from "./AutoMovieEngineMotionKeyCurve";

/** A scalar channel on shared key times. */
export interface IAutoMovieEngineMotionKeyChannelScalar {
  /** Selects a scalar channel. */
  type: "scalar";

  /** Whether the values are degrees unwrapped the short way; false when absent. */
  angle?: boolean;

  /** One key per shared time, its `time` equal to that time. */
  keys: readonly AutoMovieEngineMotionKeyCurve.IKey[];
}

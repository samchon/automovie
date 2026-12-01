import type { AutoMovieEngineMotionKeyCurve } from "./AutoMovieEngineMotionKeyCurve";

/** A rotation channel on shared key times. */
export interface IAutoMovieEngineMotionKeyChannelRotation {
  /** Selects a rotation channel. */
  type: "rotation";

  /** One key per shared time, its `time` equal to that time. */
  keys: readonly AutoMovieEngineMotionKeyCurve.IRotationKey[];
}

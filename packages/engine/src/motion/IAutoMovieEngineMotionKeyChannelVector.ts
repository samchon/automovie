import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineMotionKeyCurve as Curve } from "./AutoMovieEngineMotionKeyCurve";

/** A vector value and its interpolation at each shared key second. */
export interface IAutoMovieEngineMotionKeyChannelVector {
  /** Discriminates a vector channel. */
  readonly type: "vector";

  /** One vector per shared key second. */
  readonly values: readonly IAutoMovieVector3[];

  /** Each key's interpolation, one per shared key second. */
  readonly interpolation: readonly (
    | Omit<Curve.IVectorPassKey, "time" | "value">
    | Omit<Curve.IVectorStopKey, "time" | "value">
    | Omit<Curve.IVectorVelocityKey, "time" | "value">
  )[];
}

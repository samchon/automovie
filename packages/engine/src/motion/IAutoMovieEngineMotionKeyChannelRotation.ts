import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineMotionKeyCurve as Curve } from "./AutoMovieEngineMotionKeyCurve";

/** A rotation value and its interpolation at each shared key second. */
export interface IAutoMovieEngineMotionKeyChannelRotation {
  /** Discriminates a rotation channel. */
  readonly type: "rotation";

  /** One rotation per shared key second. */
  readonly values: readonly IAutoMovieQuaternion[];

  /** Each key's interpolation, one per shared key second. */
  readonly interpolation: readonly Omit<Curve.IRotationKey, "time" | "value">[];
}

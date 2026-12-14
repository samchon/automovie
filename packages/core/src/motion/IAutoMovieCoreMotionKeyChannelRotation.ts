import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieCoreMotionKeyCurve as Curve } from "./AutoMovieCoreMotionKeyCurve";

/** A rotation value and its interpolation at each shared key second. */
export interface IAutoMovieCoreMotionKeyChannelRotation {
  /** Discriminates a rotation channel. */
  readonly type: "rotation";

  /** One rotation per shared key second. */
  readonly values: readonly IAutoMovieQuaternion[];

  /** Each key's interpolation, one per shared key second. */
  readonly interpolation: readonly Omit<Curve.IRotationKey, "time" | "value">[];
}

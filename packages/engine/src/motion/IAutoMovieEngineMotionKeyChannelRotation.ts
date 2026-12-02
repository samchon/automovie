import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieEngineMotionKeyCurve as Curve } from "./AutoMovieEngineMotionKeyCurve";

/** A rotation value and its interpolation at each shared key second. */
export interface IAutoMovieEngineMotionKeyChannelRotation {
  readonly type: "rotation";
  readonly values: readonly IAutoMovieQuaternion[];
  readonly interpolation: readonly Omit<Curve.IRotationKey, "time" | "value">[];
}

import type { AutoMovieEngineMotionKeyCurve as Curve } from "./AutoMovieEngineMotionKeyCurve";

/** A scalar value and its interpolation at each shared key second. */
export interface IAutoMovieEngineMotionKeyChannelScalar {
  readonly type: "scalar";
  readonly angle?: boolean;
  readonly values: readonly number[];
  readonly interpolation: readonly (
    | Omit<Curve.IPassKey, "time" | "value">
    | Omit<Curve.IStopKey, "time" | "value">
    | Omit<Curve.IVelocityKey, "time" | "value">
  )[];
}

import type { AutoMovieEngineMotionKeyCurve as Curve } from "./AutoMovieEngineMotionKeyCurve";

/** A scalar value and its interpolation at each shared key second. */
export interface IAutoMovieEngineMotionKeyChannelScalar {
  /** Discriminates a scalar channel. */
  readonly type: "scalar";

  /**
   * Whether the values are angles in degrees, unwrapped along the keys the
   * short way round. Absent, they are plain numbers.
   */
  readonly angle?: boolean;

  /** One value per shared key second. */
  readonly values: readonly number[];

  /** Each key's interpolation, one per shared key second. */
  readonly interpolation: readonly (
    | Omit<Curve.IPassKey, "time" | "value">
    | Omit<Curve.IStopKey, "time" | "value">
    | Omit<Curve.IVelocityKey, "time" | "value">
  )[];
}

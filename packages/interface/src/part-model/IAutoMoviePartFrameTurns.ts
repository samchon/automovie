/**
 * Authored rigid frame oriented by ordered elemental rotations about its own axes, without
 * quaternion algebra.
 *
 * Each turn is applied in written order about the frame's current right-handed axis
 * (intrinsic composition `q = q_1 * q_2 * ... * q_n`), counterclockwise seen from the tip
 * of the positive axis. An empty list leaves the frame aligned with its enclosing frame.
 */
export interface IAutoMoviePartFrameTurns {
  readonly type: "turns";

  /** Origin translation `[x, y, z]` in metres in the enclosing frame. */
  readonly xyz: readonly [number, number, number];

  /** Ordered intrinsic rotations in degrees. Empty leaves orientation at identity. */
  readonly turns: readonly IAutoMoviePartFrameTurns.ITurn[];
}

export namespace IAutoMoviePartFrameTurns {
  /** One elemental right-handed turn about a coordinate axis. */
  export interface ITurn {
    /** Axis of rotation in the current frame. */
    readonly axis: "x" | "y" | "z";

    /** Rotation angle in degrees, counterclockwise seen from the positive axis tip. */
    readonly degrees: number;
  }
}

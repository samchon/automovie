/**
 * How a depth picture maps camera-space distance to grey over a stated range,
 * near bright.
 *
 * With `z` the distance in metres, `linear` gives
 * `(far - z) / (far - near)` and `inverse` gives
 * `(1 / z - 1 / far) / (1 / near - 1 / far)`, both clamped to 0 and 1. Where
 * `near` equals `far`, every surface is 1. A picture whose range is recorded
 * gives the distance back.
 */
export interface IAutoMovieDepthRange {
  /** Whether grey is linear in the distance or in its reciprocal. */
  law: "linear" | "inverse";

  /**
   * Distance in metres that maps to white: zero or more, and more than zero
   * for the `inverse` law.
   */
  near: number;

  /** Distance in metres that maps to black, not less than `near`. */
  far: number;
}

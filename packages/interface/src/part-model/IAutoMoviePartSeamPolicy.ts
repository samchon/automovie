/**
 * Requested geometric continuity and tolerances for joining two compatible visual boundaries.
 */
export interface IAutoMoviePartSeamPolicy {
  /** Requested continuity order: positional (`"G0"`) or tangent-plane (`"G1"`). */
  readonly continuity: "G0" | "G1";

  /**
   * Maximum positional separation in metres along the joined boundary ring.
   *
   * @minimum 0
   */
  readonly distance: number;

  /**
   * Maximum tangent-plane angle in degrees across smooth spans.
   * Required when `continuity` is `"G1"`; omit for `"G0"`.
   *
   * @minimum 0
   */
  readonly angle?: number;
}

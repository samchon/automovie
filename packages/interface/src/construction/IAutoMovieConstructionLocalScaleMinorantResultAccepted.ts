/** The success variant of `Result`. */
export interface IAutoMovieConstructionLocalScaleMinorantResultAccepted {
  /** The attenuated field passed every bound and certificate. */
  success: true;

  /**
   * The new certified factor `alpha * v` per original column, each in `(0,
   * 1]`; the caller scales raw first jets by it and raw second jets by its
   * square.
   */
  field: number[];

  /**
   * The one uniform multiplier, in `(0, 1]`: the Float64 predecessor of the
   * smallest violated-cap ratio `F_k / v_k`, or exactly 1 when no cap is
   * violated.
   */
  alpha: number;

  /**
   * Column indices of the violated caps whose ratio attains that smallest
   * value; empty when no cap is violated.
   */
  limitingIndices: number[];
}

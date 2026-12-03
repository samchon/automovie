/** The failure variant of `Result`. */
export interface IAutoMovieConstructionLocalScaleMinorantResultRefused {
  /** The field could not be certified; nothing was retried. */
  success: false;

  /**
   * The check that refused.
   *
   * - `input-field`: the last field is empty or holds a value outside `(0, 1]`.
   * - `input-cap`: no caps were given, or a cap's index is outside the field or
   *   repeated, its factor is outside `(0, 1]` or its logarithm is positive.
   * - `held-certificate`: an admitted cap factor fails the certificate.
   * - `ratio`: a violated cap's ratio falls outside `(0, 1]`.
   * - `alpha`: the attenuation candidate falls outside `(0, 1]`.
   * - `candidate-field`: an attenuated factor falls outside `(0, 1]`.
   * - `candidate-cap`: an attenuated factor exceeds its cap's factor.
   * - `candidate-log`: an attenuated factor's natural logarithm exceeds its
   *   cap's bound.
   * - `candidate-certificate`: a final factor fails the certificate.
   */
  stage:
    | "input-field"
    | "input-cap"
    | "held-certificate"
    | "ratio"
    | "alpha"
    | "candidate-field"
    | "candidate-cap"
    | "candidate-log"
    | "candidate-certificate";

  /**
   * The original column index the refusal concerns, or `null` when it
   * concerns the whole field or names no valid column.
   */
  index: number | null;

  /**
   * Why it refused: the engine's own statement, or the certificate's returned
   * reason for a certificate stage.
   */
  reason: string;
}

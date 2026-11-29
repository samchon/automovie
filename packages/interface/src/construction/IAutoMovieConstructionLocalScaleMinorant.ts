/** Certify one uniform attenuation of a positive nonuniform scale field. */
export namespace IAutoMovieConstructionLocalScaleMinorant {
  /** An admitted forward factor and its existing logarithmic upper bound. */
  export interface ICap {
    /** Original column index in the scale field. */
    readonly index: number;

    /** Previously admitted factor, in (0, 1]. */
    readonly factor: number;

    /** Existing finite nonpositive upper bound in natural-log scale. */
    readonly logarithm: number;
  }

  /**
   * Reuse the caller's literal geometry certificate, returning null on success.
   * The callback is synchronous, nonthrowing and does not mutate the inputs. It
   * checks scaled-vector validity at every column and the original forward
   * predicate only when forward is true. It runs first on each admitted F, then
   * on every final factor; backward geometry is never forward-certified.
   */
  export type Certify = (
    index: number,
    factor: number,
    forward: boolean,
  ) => string | null;

  /** A certified field or the exact stage and column that refused publication. */
  export type Result = IResultAccepted | IResultRefused;

  /** The success variant of `Result`. */
  export interface IResultAccepted {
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

  /** The failure variant of `Result`. */
  export interface IResultRefused {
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
}

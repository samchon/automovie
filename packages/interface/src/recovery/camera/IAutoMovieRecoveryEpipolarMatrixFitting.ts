/** Callable normalized eight-point design fit for a pixel fundamental matrix. */

export namespace IAutoMovieRecoveryEpipolarMatrixFitting {
  /** Result of the operation: Require at least eight paired points. */
  export interface IResult {
    /**
     * Unit-norm row-major pixel fundamental matrix, with its largest-magnitude
     * entry nonnegative.
     */
    matrix: number[];
    /** Eighth-to-largest singular value ratio of the normalized original design. */
    designSingularRatio: number;
  }
}

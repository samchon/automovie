/**
 * Callable assembly of the reduced chart objective and original-data rank
 * diagnostics.
 */

export namespace IAutoMovieRecoveryChartFitSystem {
  /**
   * The assembled normalized least-squares system of a reduced chart fit and
   * its rank diagnostics.
   */
  export interface IResult {
    /** Original normalized Gram diagonal in independent slot order. */
    diagonal: Float64Array;

    /** Symmetric sparse normalized Gram maps in independent slot order. */
    hessian: Map<number, number>[];

    /** Normalized right-hand values interleaved by control and coordinate. */
    rhs: Float64Array;

    /** Largest stored reduced row address population before its work cap. */
    maximumRowTerms: number;

    /** Actual derivative rows used during assembly. */
    physicalJetRows: number;

    /** Constant term of the weighted normalized least-squares objective. */
    leastSquaresConstant: number;

    /** Assembly rank and population findings carried to the final report. */
    diagnostics: string[];

    /** Count of independent controls with exact zero Gram diagonal. */
    unseen: number;

    /** Number of directions that the observation rows resolve above rounding. */
    dataRowRank: number;

    /**
     * Relative singular value at or below which the normal equations no longer
     * resolve a direction.
     */
    rankTolerance: number;

    /** Number of directions that the normal equations resolve. */
    observationRank: number;

    /** Smallest over largest singular value of the column-scaled rows. */
    conditionRatio: number;

    /** Original IDs of the controls that take part in an unresolved direction. */
    unresolvedControls: number[];
  }
}

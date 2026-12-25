/**
 * Result of appending one constraint row to an incremental `L D L^T` active-set
 * factorization.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): the result of an added row
 */
export interface IIncrementalLdlAddResult {
  /** Working-set index assigned to the appended row. */
  readonly index: number;

  /** Schur-complement diagonal pivot `D[index]`. */
  readonly pivot: number;

  /** Whether the appended row made the active-set Gram matrix singular. */
  readonly singular: boolean;
}

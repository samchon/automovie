/**
 * Result of appending one constraint row to an incremental `L D L^T` active-set
 * factorization.
 *
 * Source: `darnstrom/daqp@23adf78c95` (MIT), `src/factorization.c:19-115`.
 */
export interface IIncrementalLdlAddResult {
  /** Working-set index assigned to the appended row. */
  readonly index: number;

  /** Schur-complement diagonal pivot `D[index]`. */
  readonly pivot: number;

  /** Whether the appended row made the active-set Gram matrix singular. */
  readonly singular: boolean;
}

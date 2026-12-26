import type { IPatchTerm } from "./IPatchTerm";

/** Elimination prepared for all matrices whose entries join the same unknowns. */
export interface IPatchSystem {
  /** Whether every entry of these matrices has its place in the elimination. */
  covers: (terms: readonly IPatchTerm[]) => boolean;

  /**
   * Factor the sum of matrices that it covers. The solver holds until the next
   * factorization; null when the sum is not positive definite.
   */
  factor: (
    terms: readonly IPatchTerm[],
  ) => ((right: Float64Array) => Float64Array) | null;
}

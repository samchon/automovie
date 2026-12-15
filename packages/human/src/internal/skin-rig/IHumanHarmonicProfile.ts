/**
 * Mutable opt-in counters accumulated by `prepareHumanHarmonicField` across
 * patch construction and repeated conjugate-gradient solves.
 *
 * Omission skips all counter increments with zero runtime overhead.
 */
export interface IHumanHarmonicProfile {
  /** Number of non-empty harmonic patches prepared. */
  patches: number;

  /** Sum of free unknown vertices across prepared patches. */
  unknowns: number;

  /** Sum of positive cotangent edge entries across prepared patches. */
  edges: number;

  /** Number of `solve(rhs)` invocations executed. */
  solves: number;

  /** Total conjugate-gradient iterations executed across all `solve(rhs)` calls. */
  iterations: number;
}

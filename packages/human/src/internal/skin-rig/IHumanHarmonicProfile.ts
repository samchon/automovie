/**
 * Mutable opt-in counters accumulated by `prepareHumanHarmonicField` across
 * patch construction and repeated conjugate-gradient solves.
 *
 * Omission skips all counter increments with zero runtime overhead.
 */
export interface IHumanHarmonicProfile {
  /** Start an ordered triangle scan and observe only evaluated cotangents. */
  onPatch?: (
    triangles: number,
  ) => (
    origin: number,
    a: number,
    b: number,
  ) => void;

  /** Corner work attributed to this group of patches on one welded rest mesh. */
  counts?: Readonly<Record<string, number>>;

  /**
   * Number of non-empty harmonic patches prepared.
   *
   * @minimum 0
   */
  patches: number;

  /**
   * Sum of free unknown vertices across prepared patches.
   *
   * @minimum 0
   */
  unknowns: number;

  /**
   * Sum of positive cotangent edge entries across prepared patches.
   *
   * @minimum 0
   */
  edges: number;

  /**
   * Number of `solve(rhs)` invocations executed.
   *
   * @minimum 0
   */
  solves: number;

  /**
   * Total conjugate-gradient iterations executed across all `solve(rhs)` calls.
   *
   * @minimum 0
   */
  iterations: number;
}

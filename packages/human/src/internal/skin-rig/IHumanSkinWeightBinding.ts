/**
 * Evaluated four-influence skeletal binding at one vertex or material
 * coordinate.
 */
export interface IHumanSkinWeightBinding {
  /** Up to four joint identifiers in descending weight order. */
  joints: [
    string,
    string,
    string,
    string,
  ];

  /** Nonnegative normalized weights aligned with `joints`, summing to one. */
  weights: [number, number, number, number];

  /**
   * Sum of positive weights dropped when truncating to four influences, before
   * renormalization.
   */
  discardedMass: number;
}

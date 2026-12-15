import type { AutoMovieSkinJoint } from "../../skeleton/AutoMovieSkinJoint";

/**
 * Evaluated four-influence skeletal binding at one vertex or material
 * coordinate.
 */
export interface IAutoMovieHumanSkinWeightBinding {
  /** Up to four joint identifiers in descending weight order. */
  joints: [
    AutoMovieSkinJoint,
    AutoMovieSkinJoint,
    AutoMovieSkinJoint,
    AutoMovieSkinJoint,
  ];

  /** Nonnegative normalized weights aligned with `joints`, summing to one. */
  weights: [number, number, number, number];

  /**
   * Sum of positive weights dropped when truncating to four influences, before
   * renormalization.
   */
  discardedMass: number;
}

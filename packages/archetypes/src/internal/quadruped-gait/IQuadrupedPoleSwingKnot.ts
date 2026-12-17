import type { AutoMovieArchetypeQuadrupedMotion } from "../../animals/domestic/AutoMovieArchetypeQuadrupedMotion";

/**
 * One fixed share of a swing read for its pole crossings, with its eased
 * share, rise and body-path weight.
 */
export interface IQuadrupedPoleSwingKnot extends AutoMovieArchetypeQuadrupedMotion.ISwingResult {
  /**
   * The share of the swing's duration, 0 to 1.
   *
   * @minimum 0
   * @maximum 1
   */
  share: number;

  /** The body path's weight at the eased share. */
  weight: number;
}

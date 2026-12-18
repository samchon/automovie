import type { IAutoMovieHumanReferenceOutlineTypes } from "./IAutoMovieHumanReferenceOutlineTypes";

/**
 * Type contracts exchanged by AutoMovieHumanReferenceOutlines; runtime
 * evaluation remains in Human.
 */
export namespace IAutoMovieHumanReferenceOutlines {
  /**
   * The gluteal mass's footprint about the buttock's most posterior point,
   * women and men apart, the medial edge toward the cleft.
   */
  export interface IGlutealFootprint {
    /** The average woman's footprint. */
    readonly female: IAutoMovieHumanReferenceOutlineTypes.IFootprint;
    /** The average man's footprint. */
    readonly male: IAutoMovieHumanReferenceOutlineTypes.IFootprint;
  }
}

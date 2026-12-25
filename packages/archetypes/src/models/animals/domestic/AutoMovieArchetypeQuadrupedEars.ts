import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Two flat ears rooted in a four-legged animal's head.
 *
 * A published ear length and breadth give each plate its length and width. Its
 * thickness and direction are estimates, not measured ear anatomy.
 */
export namespace AutoMovieArchetypeQuadrupedEars {
  /** One ear plate, its sizes over the height at the withers. */
  export interface IProfile {
    /**
     * Length from base to tip.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * Breadth.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Authored thickness.
     *
     * @exclusiveMinimum 0
     */
    plateThickness: number;

    /**
     * Authored direction of the left ear at rest, of any nonzero length, in the
     * model's axes; the right one mirrors X.
     */
    direction: IAutoMovieVector3;
  }
}

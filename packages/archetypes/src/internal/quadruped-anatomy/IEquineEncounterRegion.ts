import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * Where a region is on the body.
 */
export interface IEquineEncounterRegion {
  /**
   * The bar it lies on.
   */
  bar: AutoMovieArchetypeQuadrupedBody.Bone;

  /**
   * The share along the bar, from its start.
   */
  along: number;
}

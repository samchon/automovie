/**
 * Truncation statistics recorded when reducing evaluated weights to glTF's
 * four-influence limit over one surface owner region.
 */
export interface IAutoMovieHumanSkinDiscardSummary {
  /** Maximum discarded weight mass on any vertex in the region. */
  max: number;

  /** Arithmetic mean discarded weight mass across the region's vertices. */
  mean: number;

  /** Number of vertices evaluated in the region. */
  vertexCount: number;
}

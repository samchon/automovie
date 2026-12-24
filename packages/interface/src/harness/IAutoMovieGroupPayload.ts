/**
 * A screenplay refinement group explains why its children belong together, such
 * as a montage or exchange.
 *
 * `renderScreenplay` prints the rationale in brackets before the children.
 */
export interface IAutoMovieGroupPayload {
  /** Nonblank prose explaining the grouping. */
  rationale: string;
}

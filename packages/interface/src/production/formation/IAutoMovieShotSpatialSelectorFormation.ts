/** The `kind: "formation"` variant of `IAutoMovieShotSpatialSelector`. */
export interface IAutoMovieShotSpatialSelectorFormation {
  /**
   * Stored formation position centroid under whole-unit motion, without
   * recomputing reform layouts or member exceptions.
   */
  kind: "formation";

  /** Exact formation design id. */
  id: string;
}

/**
 * Optional per-request visual detail overrides for realizing a compiled part-model's
 * appearance without recomputing or mutating its physical, mass or kinematic tables.
 */
export interface IAutoMovieGeometryPartAppearanceOptions {
  /**
   * Optional root detail override applied to every occurrence unless overridden more
   * specifically by `detailByOccurrence`.
   */
  readonly detail?: "low" | "high";

  /**
   * Optional per-occurrence detail overrides keyed by `JSON.stringify(occurrence.path)`.
   */
  readonly detailByOccurrence?: Readonly<Record<string, "low" | "high">>;
}

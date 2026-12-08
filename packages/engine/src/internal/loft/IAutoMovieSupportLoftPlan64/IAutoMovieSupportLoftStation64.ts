/** A span endpoint or a feasible interior event where planes coincide. */
export interface IAutoMovieSupportLoftStation64 {
  /**
   * Local span phase in [0, 1].
   *
   * Merged roots satisfy all incident planes.
   */
  phase: number;

  /** Ascending incident plane ordinal triples, possibly empty at ends. */
  triples: [number, number, number][];
}

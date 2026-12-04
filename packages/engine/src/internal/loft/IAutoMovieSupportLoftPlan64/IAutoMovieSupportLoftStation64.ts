/*
 * A span endpoint or a feasible interior event with coincident planes.
 */
export interface IAutoMovieSupportLoftStation64 {
  /*
   * Local span phase in [0, 1]. Merged roots satisfy all incident planes.
   */
  phase: number;

  /*
   * Ascending plane ordinal triples incident here, possibly empty at ends.
   */
  triples: [number, number, number][];
}

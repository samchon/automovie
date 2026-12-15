/** Callable broad original face support for a raw plane-cut contour. */

export namespace IAutoMovieRecoveryContourFaceSupportCollection {
  /**
   * Input `points` of the operation: Collect the union of original faces
   * incident to each observed source vertex or edge address.
   */
  export type IPoints = readonly IPointsItem[];

  /** One element of `IPoints`. */
  export interface IPointsItem {
    /** First original point incidence endpoint used to resolve broad support. */
    a: number;
    /**
     * Second original point incidence endpoint, equal to the first for a vertex
     * hit.
     */
    b: number;
  }
}

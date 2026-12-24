/** Deepest physical point of one region behind the other region. */
export interface IRegionContactPocket {
  /** Zero-based vertex of the mesh. */
  readonly vertex: number;

  /**
   * Positive penetration in metres, measured from the opposing surface.
   *
   * @exclusiveMinimum 0
   */
  readonly depth: number;
}

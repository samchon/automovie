/** Deepest physical point of one region behind the other region. */
export interface IHumanSelfContactPocket {
  /** Zero-based vertex in the combined body and part buffers. */
  readonly vertex: number;

  /**
   * Positive penetration in metres, measured from the opposing surface.
   *
   * @exclusiveMinimum 0
   */
  readonly depth: number;
}

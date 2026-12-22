/** A rest surface that takes part in a template's fit. */
export interface IHumanBodyTemplateFitTarget {
  /** Rest xyz triples in body metres. */
  readonly positions: ArrayLike<number>;

  /** Outward directions, one per vertex. */
  readonly normals: ArrayLike<number>;

  /** Corners of the triangles that take part, three each. */
  readonly indices: ArrayLike<number>;

  /**
   * One where a vertex has no counterpart on the other surface. It takes no
   * match and follows its neighbours.
   */
  readonly hidden?: Uint8Array;
}

/** What `triangulatePlanarGraph` makes of points and edges. */
export interface IPlanarGraphTriangles {
  /** Counterclockwise triangles inside the borders, each from its least vertex on, in rising order. */
  readonly triangles: [number, number, number][];

  /** The held edges as the triangles have them. One that passes through a point is cut there. */
  readonly held: [number, number][];

  /**
   * The first edge that could not be drawn whole and the drawn one that it crosses, or `null`.
   * The triangles leave out the rest of such an edge.
   */
  crossing: [edge: [number, number], other: [number, number]] | null;
}

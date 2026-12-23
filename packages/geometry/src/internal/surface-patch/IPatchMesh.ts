/**
 * A triangle mesh between boundary curves. Vertices below `fixed` lie on the
 * boundaries and never move; the others belong to the patch.
 */
export interface IPatchMesh {
  /** Flat vertex coordinates. */
  positions: number[];

  /** Flat triangle indices, counter-clockwise from the outside. */
  triangles: number[];

  /** Count of boundary vertices, which come first. */
  readonly fixed: number;
}

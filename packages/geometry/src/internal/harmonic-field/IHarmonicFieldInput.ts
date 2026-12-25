/**
 * A triangle mesh with the vertices whose values are to be found.
 *
 * One place is one vertex. A seam of doubled vertices is a border of the mesh and
 * stops the field.
 */
export interface IHarmonicFieldInput {
  /** Flat XYZ triples in metres. */
  positions: ArrayLike<number>;

  /** Three vertex indices per triangle, in one orientation. */
  indices: ArrayLike<number>;

  /** One on each vertex whose value is free, zero on the others. */
  free: ArrayLike<number>;
}

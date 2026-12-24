/** A triangle mesh with the vertices whose values are to be found. */
export interface IHarmonicFieldInput {
  /** Flat XYZ triples in metres. */
  positions: ArrayLike<number>;

  /** Three vertex indices per triangle, in one orientation. */
  indices: ArrayLike<number>;

  /** The first vertex at each vertex's place, itself when it stands alone. */
  coincident: ArrayLike<number>;

  /** One on each first vertex whose value is free, zero on the others. */
  free: ArrayLike<number>;

  /** The copy that carries the value of a fixed first vertex, when another. */
  carrier?: ReadonlyMap<number, number>;
}

/** One coordinate set of a source mesh and its written form. */
export interface IGltfUvSet {
  /** Accessor of the unmapped set. */
  readonly accessor: number;

  /** Coordinates as the source states them, which a map is applied to. */
  readonly source: ArrayLike<number>;

  /** Coordinates as the file stores them, which tangent frames follow. */
  readonly packed: Float32Array;
}

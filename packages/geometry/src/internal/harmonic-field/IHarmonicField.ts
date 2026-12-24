/** The smoothest extension of fixed vertex values over a triangle mesh. */
export interface IHarmonicField {
  /** The vertex of each row. */
  vertices: readonly number[];

  /** The row of a first vertex, or -1 where its value is fixed or unknown. */
  row: Int32Array;

  /** The edges between a row and a fixed vertex. */
  boundary: {
    /** The row of each edge, ascending. */
    row: Int32Array;

    /** The fixed vertex of each edge, by its carrier. */
    vertex: Int32Array;

    /** The positive weight of each edge. */
    weight: Float64Array;
  };

  /**
   * The first row of each connected part without a fixed vertex. No value is
   * given to such a part, so its values are zero.
   */
  unanchored: readonly number[];

  /**
   * Find the values of the rows from the weighted sums of their fixed
   * neighbours.
   *
   * @param load `channels` numbers per row: the sum of `weight` times the
   *   fixed value over the row's boundary edges.
   * @param channels How many independent fields are solved at once.
   * @returns `channels` numbers per row, in a new array.
   */
  solve: (load: Float64Array, channels: number) => Float64Array;
}

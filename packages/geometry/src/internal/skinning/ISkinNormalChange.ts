/** How the normals of listed vertices change between two posed places of a mesh. */
export interface ISkinNormalChange {
  /** Corners of the faces round the listed vertices that are not listed themselves, increasing. */
  readonly rim: Int32Array;

  /**
   * Write the change of each listed vertex in the rest frame at its source place in `out`.
   *
   * @param base Posed places without the displacements, for the listed vertices and the rim.
   * @param points Posed places with the displacements, for the same vertices.
   * @param blends The matrix of the blend of each listed vertex, nine entries row by row, in the
   *   order of the list.
   * @param longest The greatest length of a written change, above zero. Without it only the limit
   *   of `restoreSkinOffset` holds.
   * @returns The greatest length by which a unit normal stays short of its change, as
   *   `restoreSkinOffset` limits the way back.
   */
  readonly write: (
    base: Float64Array,
    points: Float64Array,
    blends: Float64Array,
    out: Float64Array,
    longest?: number,
  ) => number;
}

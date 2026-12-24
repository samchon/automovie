/** A ground divided into right triangles that meet edge to edge. */
export interface IGroundTriangles {
  /** World metres of one lattice cell. */
  readonly cell: number;

  /**
   * Lattice coordinates of each triangle's corners, clockwise as points of `x` and
   * `z`, its long side first: six numbers each.
   */
  readonly corners: readonly number[];

  /** Metres by which a triangle may miss the ground at most, where that is more than its tolerance, else `null`. */
  readonly miss: number | null;
}

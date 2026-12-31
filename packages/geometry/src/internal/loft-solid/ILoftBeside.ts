/** The skin of another part that is closest to a point, in cells of the finer one of both. */
export interface ILoftBeside {
  /**
   * Distance to it, or a distance within which there is none. Minus infinity where the
   * point lies deeper inside than a cell and the width of the join.
   */
  readonly far: number;
  readonly cell: number;
  /** Width of the join with it here. */
  readonly width: number;
  /** Cosine between the skin normals where the other skin was read. */
  readonly cosine?: number;
  /** Widest active join within reach of this vertex, for fold narrowing. */
  readonly fold: number;
  /** True where this vertex lies inside a cutter of its own part, so no join acts here. */
  readonly bare?: true;
  /** Neighbor index in `joins` that produced this closest reading, when any neighbor won. */
  readonly order?: number;
}

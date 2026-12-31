import type { ILoftSolid } from "../loft-solid/ILoftSolid";

/** Cells between the rings of a loft, each with its two triangles. */
export interface ILoftChart {
  readonly solid: ILoftSolid;
  /** Sketch number at both ends of every row of cells. */
  readonly stations: Float64Array;
  /** Raw strip index at which every row of cells starts, skipping empty turn seams. */
  readonly rows: Int32Array;
  /** Share around at which every column of cells starts, and one at the end. */
  readonly turns: Float64Array;
  /** Vertex at which every column starts, counted round a ring. */
  readonly columns: Int32Array;
  /** Vertices in a ring. */
  readonly wide: number;
  /**
   * Two triangles for each cell, row by row. Minus one where points meet, and in the
   * second place beside a tip.
   */
  readonly faces: Int32Array;
}

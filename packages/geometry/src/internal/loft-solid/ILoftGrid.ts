/** Samples of a loft on lines along it and round it, with their places in the grid. */
export interface ILoftGrid {
  /** Interval of the sequence and the share of it, for every ring of samples. */
  readonly us: readonly (readonly [interval: number, share: number])[];
  /** Point round the sketches and the share up to the next one, for every column of samples. */
  readonly vs: readonly (readonly [point: number, share: number])[];
  readonly positions: Float64Array;
  /** Unit normals on either side of the loft, all on the same one. */
  readonly normals: Float64Array;
  /** Sketch number along the loft and share around it, two per sample. */
  readonly charts: Float64Array;
  /** Rings that open a strip of cells. Nothing lies between the two sides of a turn. A tip opens the strip -1. */
  readonly strips: readonly number[];
  /** Columns that open a cell. Nothing lies between the two sides of a corner. */
  readonly columns: readonly number[];
  /** Sample on a ring and a column. A tip is a ring of one sample before the first or behind the last. */
  readonly at: (ring: number, column: number) => number;
}

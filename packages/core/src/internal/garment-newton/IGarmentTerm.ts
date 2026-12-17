/** One more energy of an implicit step, already scaled by the squared interval. */
export interface IGarmentTerm {
  /** Energy at the current positions. */
  readonly energy: () => number;

  /** Add the gradient per coordinate. */
  readonly force: (gradient: Float64Array) => void;

  /** Add 3 by 3 blocks of a positive semidefinite tangent, on or below the diagonal. */
  readonly stiffen: (
    add: (row: number, column: number, values: Float64Array) => void,
  ) => void;
}

/** A row of coupled dimensions whose every term has a value or a range. */
export interface IModelRow {
  /** Nonzero coefficient of each dimension, in declared order. */
  terms: readonly (readonly [string, number])[];

  /** Least value of the sum, `-Infinity` when unbounded. */
  minimum: number;

  /** Greatest value of the sum, `Infinity` when unbounded. */
  maximum: number;

  /** What couples the dimensions. */
  reason: string;
}

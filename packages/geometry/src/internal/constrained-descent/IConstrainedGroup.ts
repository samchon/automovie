import type { IConstrainedPart } from "./IConstrainedPart";

/** Rows that read the same variables and are enforced together. */
export interface IConstrainedGroup {
  /**
   * What the columns of the slopes read, part after part. Groups that share one
   * list are added up before they reach the variables.
   */
  readonly parts: readonly IConstrainedPart[];
  /** One `ConstrainedRow` per row. A row may change its kind between solves only. */
  readonly kinds: Uint8Array;
  /** One value per row, in units of that row's scale. */
  readonly values: Float64Array;
  /** Derivative of each value, row by row, over the columns of `parts`. */
  readonly slopes: Float64Array;
  /**
   * Add the second derivative of the rows, each times its force, at the point
   * of the slopes: a square matrix over the columns of `parts`, both halves of
   * it. Absent where the rows are straight. It may leave a part out, which
   * costs steps and changes no result.
   */
  bend?(forces: Float64Array, matrix: Float64Array): void;
}

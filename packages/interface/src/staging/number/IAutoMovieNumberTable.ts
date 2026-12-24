/**
 * A number read from a table by one of the values that a manner gives.
 *
 * Between two rows it changes evenly, and beyond the outer rows it keeps their
 * value. Whoever writes the table states what the value means and where the rows
 * come from.
 */
export interface IAutoMovieNumberTable {
  /** The variant. */
  readonly type: "table";

  /** Name of the value in the manner that bears on this statement. */
  readonly by: string;

  /**
   * The rows, rising in `at`.
   *
   * @minItems 1
   */
  readonly rows: readonly IAutoMovieNumberTable.IRow[];

  /**
   * What is taken when no manner gives the value. Absent, the number then has no value,
   * and what states it is left out, with a finding.
   */
  readonly otherwise?: number;
}
export namespace IAutoMovieNumberTable {
  /** One row. */
  export interface IRow {
    /** The value of the manner. */
    readonly at: number;

    /** The number that belongs to it. */
    readonly value: number;
  }
}

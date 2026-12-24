/** A number of a table at one place, with its slope on both sides of it. */
export interface IRigRow {
  /** The number. */
  readonly value: number;

  /** Its change for one unit of the argument where the argument falls. */
  readonly falling: number;

  /** Its change for one unit of the argument where the argument grows. It differs from `falling` at a row alone. */
  readonly growing: number;
}

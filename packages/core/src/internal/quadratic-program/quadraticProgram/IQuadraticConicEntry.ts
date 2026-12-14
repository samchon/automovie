/** One signed coefficient of an expanded column, by cone row. */
export interface IQuadraticConicEntry {
  /** The cone row. */
  row: number;

  /** The signed coefficient. */
  value: number;
}

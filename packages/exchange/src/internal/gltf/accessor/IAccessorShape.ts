/** Layout of one accessor element, stored column by column. */
export interface IAccessorShape {
  /** Components of one column. */
  rows: number;

  /** Number of columns, one for a scalar or a vector. */
  columns: number;
}

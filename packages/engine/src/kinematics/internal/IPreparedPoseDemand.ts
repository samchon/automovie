/*
 * The rows one read returns and the rows it composes.
 */
export interface IPreparedPoseDemand {
  /*
   * The demanded rows, ascending.
   */
  readonly rows: readonly number[];

  /*
   * The demanded rows and their ancestors, ascending; undefined for every row.
   */
  readonly closure: readonly number[] | undefined;
}

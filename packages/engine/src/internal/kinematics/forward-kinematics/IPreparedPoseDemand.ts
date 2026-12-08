/** The output rows and the ancestor closure needed to compute them. */
export interface IPreparedPoseDemand {
  /**
   * The demanded rows, ascending.
   */
  readonly rows: readonly number[];

  /**
   * The demanded rows and their ancestors, ascending; undefined for every row.
   */
  readonly closure: readonly number[] | undefined;

  /**
   * Which rows the closure composes; undefined when every row is composed.
   */
  readonly needed: readonly boolean[] | undefined;
}

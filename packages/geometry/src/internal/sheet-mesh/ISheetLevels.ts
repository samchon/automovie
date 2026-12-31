/** Straight lines across a whole sheet outline on which a row or a column of its mesh has to lie. */
export interface ISheetLevels {
  /** Lines of constant `x`, metres. They belong to a rectangle whose sides run along the threads. */
  readonly x: readonly number[];

  /** Lines of constant `z`, metres. */
  readonly z: readonly number[];
}

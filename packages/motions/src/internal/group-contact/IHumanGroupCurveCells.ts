import type { IHumanGroupTranslationCell } from "./IHumanGroupTranslationCell";

/** A translation curve's cell boundaries and the cell holding a second. */
export interface IHumanGroupCurveCells {
  /** The cells' boundary seconds. */
  keys: readonly number[];

  /** The cell holding `time`. */
  cell: (time: number) => IHumanGroupTranslationCell;
}

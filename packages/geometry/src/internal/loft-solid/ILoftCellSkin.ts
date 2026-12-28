import type { ILoftComposition } from "./ILoftComposition";

/** A skin in a cell, with the numbers of the parts that shape it. */
export interface ILoftCellSkin {
  readonly tree: ILoftComposition;
  readonly places: readonly number[];
}

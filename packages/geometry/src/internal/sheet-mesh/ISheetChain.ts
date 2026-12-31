import type { ISheetForm } from "./ISheetForm";

/** The points of a mesh on one straight hold. */
export interface ISheetChain {
  /** Piece of the sheet in whose plane the hold lies. */
  readonly piece: number;

  /** Plane of that piece. */
  readonly form: ISheetForm;

  /** Points from one end of the hold to the other, joined by edges of the piece. */
  readonly row: readonly number[];
}

import type { ISheetForm } from "./ISheetForm";

/** One flat piece belonging to a laid sheet surface. */
export interface ILaidSheetPiece {
  /** Middle plane and outline of the piece. */
  readonly form: ISheetForm;

  /** Three point indices per triangle, referencing the sheet's shared point list. */
  readonly triangles: Uint32Array;
}

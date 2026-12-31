import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";

/** A straight hold on one piece of a sheet, both of whose ends are points of the mesh. */
export interface ISheetLine {
  /** Piece of the sheet. */
  readonly piece: number;

  /** Plane of that piece. */
  readonly form: ISheetForm;

  /** Start of the line in the plane of the piece, `x` and `z` as `flatOf` gives them. */
  readonly from: IAutoMovieVector3;

  /** Unit direction of the line in that plane. */
  readonly way: IAutoMovieVector3;

  /** Points of the mesh at its ends. */
  readonly ends: readonly [number, number];
}

import type { ISubdivisionStencilRows } from "./ISubdivisionStencilRows";

/** Writes the rows of a sparse table one after another, each as a sum of rows. */
export interface ISubdivisionRowWriter {
  /** Add a row of another table with the same columns, scaled, to the open row. */
  readonly add: (
    table: Pick<ISubdivisionStencilRows, "offsets" | "indices" | "weights">,
    row: number,
    scale: number,
  ) => void;

  /** Close the open row and begin the next. */
  readonly end: () => void;

  /** The table of all rows, once each is closed. */
  readonly rows: () => ISubdivisionStencilRows;
}

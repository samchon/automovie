import type { IMassSpan } from "./IMassSpan";

/** One cell of the common time as one group passes it. */
export interface IHeldCut extends IMassSpan {
  /** Number of the cell. */
  readonly cell: number;

  /** Whether it belongs to the rest behind a free end. */
  readonly rest: boolean;
}

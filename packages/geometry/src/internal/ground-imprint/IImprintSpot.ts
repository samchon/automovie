import type { IImprintColumn } from "./IImprintColumn";

/** One column under a body and the lower side of the body above it. */
export interface IImprintSpot {
  /** The column. */
  readonly column: IImprintColumn;

  /** Height of the lower side of the body in its stated pose, metres. */
  readonly lower: number;

  /** Current column height minus `lower`, metres, when precomputed at spot creation. */
  readonly touch?: number;
}

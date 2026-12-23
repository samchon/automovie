import type { IAutoMovieBlendColumn } from "../solid/IAutoMovieBlendColumn";


/** The `kind: "prepared"` variant of `Event`. */
export interface IAutoMovieConstructionSplitBandTraceEventPrepared {
  /** Discriminator: the columns are prepared. */
  kind: "prepared";

  /** The band's name. */
  name: string;

  /** Each column's matched phase along the child rail, in clock order. */
  childPhases: number[];

  /** The prepared blend columns, in clock order. */
  columns: IAutoMovieBlendColumn[];

  /** The indices of the backward columns. */
  backward: number[];

  /** The indices of the forward columns, in clock order. */
  forwardIndices: number[];

  /**
   * Each forward column's largest ribbon scale that keeps it monotone along
   * its chord, in `forwardIndices` order.
   */
  factors: number[];

  /** The one ribbon scale under which every forward column stays monotone. */
  commonFactor: number;
}

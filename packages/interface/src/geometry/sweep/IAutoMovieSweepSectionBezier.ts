import type { IAutoMovieSweepSection } from "./IAutoMovieSweepSection";

/**
 * Closed piecewise cubic B?zier with one anchor and two handle entries per
 * segment.
 */
export interface IAutoMovieSweepSectionBezier {
  /** Selects periodic piecewise cubic B?zier evaluation. */
  type: "bezier";

  /**
   * Finite control entries in triples of anchor, outgoing handle and next
   * anchor's incoming handle, with a positive number of segments.
   */
  points: IAutoMovieSweepSection.IPoint[];
}

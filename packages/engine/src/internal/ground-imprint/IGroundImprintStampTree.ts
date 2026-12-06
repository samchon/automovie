import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** A median-split box node holding the earliest press index below it. */
export interface IGroundImprintStampTree {
  bounds: IGroundImprintBounds;
  first: number;
  children?: readonly [IGroundImprintStampTree, IGroundImprintStampTree];
}

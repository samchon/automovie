import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";

/** A competing parameter pair and its scaled residual length. */
export interface IClosestSegmentOffer extends IClosestSegmentParameters {
  distance: number;
}

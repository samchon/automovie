import type { IRoundSplitBandForkSide } from "./IRoundSplitBandForkSide";

/** Exact one-sided clock derivatives where a host arc meets the median seam. */
export interface IRoundSplitBandFork {
  /** The loop's clock at the fork. */
  clock: number;

  /** Derivatives on the side before the fork. */
  before: IRoundSplitBandForkSide;

  /** Derivatives on the side after the fork. */
  after: IRoundSplitBandForkSide;

  /** Whether the knot belongs to the side after the fork. */
  rightAtKnot: boolean;
}

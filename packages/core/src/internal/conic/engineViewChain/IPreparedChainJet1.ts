import type { ICompiledChainSection } from "./ICompiledChainSection";

/**
 * Precomputed station-only first-order (`D1`) arc coefficients for a prepared
 * view chain section.
 */
export interface IPreparedChainJet1 {
  readonly compiled: ICompiledChainSection;
  readonly p0x0: Float64Array;
  readonly p0x1: Float64Array;
  readonly p0y0: Float64Array;
  readonly p0y1: Float64Array;
  readonly ax0: Float64Array;
  readonly ax1: Float64Array;
  readonly ay0: Float64Array;
  readonly ay1: Float64Array;
  readonly p2x0: Float64Array;
  readonly p2x1: Float64Array;
  readonly p2y0: Float64Array;
  readonly p2y1: Float64Array;
  readonly w0: Float64Array;
  readonly w1: Float64Array;
}

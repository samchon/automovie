import type { ICompiledChainSection } from "./ICompiledChainSection";

/**
 * Precomputed station-only first-order (`D1`) arc coefficients for a prepared
 * view chain section.
 *
 * `data` stores 14 contiguous doubles per arc at `idx * 14`:
 * `[p0x0, p0x1, p0y0, p0y1, ax0, ax1, ay0, ay1, p2x0, p2x1, p2y0, p2y1, w0, w1]`.
 */
export interface IPreparedChainJet1 {
  readonly compiled: ICompiledChainSection;
  readonly data: Float64Array;
}

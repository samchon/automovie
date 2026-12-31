import type { IFrameRates } from "../least-work/IFrameRates";

/** What bounds the cubics between two samples that are played. Only the lengths and the first two rates are read. */
export interface IPlayedRates {
  /** Four coefficients for each number of the row, over a clock from 0 to 1. */
  readonly coefficients: Float64Array;

  /** The attitude of the root. */
  readonly rootTurn: Float64Array;

  /** One coordinate in its own unit. */
  readonly coordinate: (coordinate: number) => Float64Array;

  /** Joint motion in its parent. Omit the fixed offset only for derivatives in a nonrotating parent. */
  readonly joint: (link: number, includeOffset?: boolean) => IFrameRates;
}

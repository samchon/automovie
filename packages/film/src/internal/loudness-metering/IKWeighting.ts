/** Coefficients of both K-weighting stages; the leading `a` of each is 1. */
export interface IKWeighting {
  readonly shelfB: readonly [number, number, number];
  readonly shelfA: readonly [number, number];
  /** The numerator of the high-pass is 1, −2, 1. */
  readonly highPassA: readonly [number, number];
}

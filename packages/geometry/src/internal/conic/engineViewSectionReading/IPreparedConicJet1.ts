/**
 * Station-invariant first-order conic quarter constants precomputed once per
 * station so `evaluate1ConicPrepared` skips redundant divisions, weights, and
 * normalizations on every phase query.
 *
 * Indexed by `slot = q * 2 + (reverse ? 1 : 0)` for `q in 0..3`.
 */
export interface IPreparedConicJet1 {
  readonly w0: Float64Array;
  readonly twoW0: Float64Array;
  readonly twoW1: Float64Array;
  readonly scale: Float64Array;
  readonly a0: Float64Array;
  readonly a1: Float64Array;
  readonly b0: Float64Array;
  readonly b1: Float64Array;
}

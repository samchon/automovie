/** A symmetric positive system `A x = b` with several right sides at once. */
export interface IConjugateGradientSystem {
  /** The diagonal of `A`, positive in every row. */
  diagonal: Float64Array;

  /** Write `A` times `from` into `to`, `channels` numbers per row each. */
  apply: (from: Float64Array, to: Float64Array) => void;

  /** The right sides, `channels` numbers per row. */
  load: Float64Array;

  /** The number of right sides. */
  channels: number;

  /** The share of a right side's squared length at which its answer is taken. */
  tolerance: number;

  /** The most steps to take. */
  limit: number;
}

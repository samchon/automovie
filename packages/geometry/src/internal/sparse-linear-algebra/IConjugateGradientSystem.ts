/** A symmetric positive system `A x = b` with several right sides at once. */
export interface IConjugateGradientSystem {
  /** The diagonal of `A`, positive in every row. */
  diagonal: Float64Array;

  /** Write `A` times `from` into `to`, `channels` numbers per row each. */
  apply: (from: Float64Array, to: Float64Array) => void;

  /** Optional CSR form of `A x = D x - C x` enabling fused SpMV and row energy. */
  readonly csr?: {
    readonly start: Int32Array;
    readonly neighbour: Int32Array;
    readonly coupling: Float64Array;
  };

  /** The right sides, `channels` numbers per row. */
  load: Float64Array;

  /** The number of right sides. */
  channels: number;

  /** The share of a right side's squared length at which its answer is taken. */
  tolerance: number;

  /** The most steps to take. */
  limit: number;
}

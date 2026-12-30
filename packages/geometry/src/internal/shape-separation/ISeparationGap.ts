/** Exact signed root less the radius, scaled by 2^scale / denominator. */
export interface ISeparationGap {
  /** Inside a solid the nearest boundary gives a negative signed root. */
  readonly interior?: boolean;
  readonly squared: bigint;
  readonly radius: bigint;
  readonly scale: number;
  readonly denominator: bigint;
}

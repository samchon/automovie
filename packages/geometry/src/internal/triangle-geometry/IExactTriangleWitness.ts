/** Shares s / divisor and t / divisor, squared distance residual / denominator. */
export interface IExactTriangleWitness {
  readonly s: bigint;
  readonly t: bigint;
  readonly divisor: bigint;
  readonly residual: bigint;
  readonly denominator: bigint;
}

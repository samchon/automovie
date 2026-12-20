// Integer fractions keep frame boundaries exact across gaps, trims and speed changes.
export interface IRatio {
  readonly n: bigint;
  readonly d: bigint;
}

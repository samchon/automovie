/** Directed upper bound, in exact multiples of the least binary64 subnormal. */
export interface ITimeEdge {
  readonly from: number;
  readonly to: number;
  readonly constraint: number;
  readonly side: "lower" | "upper";
  readonly low: bigint;
  readonly high: bigint;
}

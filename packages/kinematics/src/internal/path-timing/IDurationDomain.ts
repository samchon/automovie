/** Feasible seconds between inclusive extrema, excluding open holes. */
export interface IDurationDomain {
  readonly minimum: number;
  /** Omit for an unbounded duration. */
  readonly maximum?: number;
  readonly blocked?: readonly (readonly [number, number])[];
}

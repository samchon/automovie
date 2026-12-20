/** Contiguous half-open work slice `[start, end)` inside `[0, count)`. */
export interface IImplicitWorkRange {
  readonly start: number;
  readonly end: number;
}

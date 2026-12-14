/**
 * Numeric subtree totals.
 */
export interface IBase {
  readonly value: readonly number[];
  readonly roundoff: readonly number[];
  readonly sum: readonly number[];
  readonly maximum: readonly number[];
  readonly start: number;
}

/**
 * Roots enclosed between two binary64 times.
 *
 * `after` is the polynomial's sign just after the enclosed roots.
 */
export interface IGridRoot {
  readonly start: number;
  readonly end: number;
  readonly count: number;
  readonly after: number;
}

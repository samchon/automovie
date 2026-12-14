/** The result of the prepared sweep. */
export interface IHingedSwivelSweepResult<T> {
  chosen: T | null;
  skipped: boolean;
}

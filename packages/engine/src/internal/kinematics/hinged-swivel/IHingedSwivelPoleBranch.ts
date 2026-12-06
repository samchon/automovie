/**
 * One bend branch as the search reads it.
 */
export interface IHingedSwivelPoleBranch<T> {
  /**
   * The branch's scored candidate at a swivel, degrees.
   */
  probe: (angle: number) => T;

  /**
   * Whether every swivel from `low` to `high` degrees certainly overshoots;
   * null when nothing is refused.
   */
  refused: ((low: number, high: number) => boolean) | null;
}

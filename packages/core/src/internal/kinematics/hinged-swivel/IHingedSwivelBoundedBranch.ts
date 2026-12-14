/**
 * One bend branch of the sweep.
 */
export interface IHingedSwivelBoundedBranch<T> {
  /**
   * The actual scorer at a swivel, degrees.
   */
  probe: (angle: number) => T;

  /**
   * The one search's list of scored steps, by sweep step.
   */
  steps: (T | undefined)[];

  /**
   * The one search's list of refinements, by the step whose bracket they
   * refine.
   */
  refined: (T | undefined)[];

  /**
   * Whether every swivel from `low` to `high` degrees is certain to
   * overshoot; none to refuse nothing.
   */
  refused: ((low: number, high: number) => boolean) | null;

  /**
   * A certified lower bound of the exact deviation of every candidate at a
   * swivel from `low` to `high` degrees.
   */
  bound: (low: number, high: number) => number;
}

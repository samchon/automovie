/** The step of a goal whose primary level is served, at one damping. */
export interface IServedGoalStep {
  /**
   * The step that lowers the goal most without moving the primary or crossing a
   * linearized inequality, or null when the program cannot be solved.
   */
  step(): number[] | null;

  /**
   * The least correction, in the goal's metric, that returns a trial inside the
   * rows linearized at the iterate, or null when they conflict.
   *
   * @param primary How far the trial moved the primary residual, or null when it
   *   is within its tolerance and only has to stay. The part no variable turns
   *   is left.
   * @param inequalities The trial's inequalities, with the margins to aim for.
   */
  restore(
    primary: readonly number[] | null,
    inequalities: readonly number[],
  ): number[] | null;
}

/**
 * The warp between the score's time and the movement's.
 */
export interface IDanceAsynchronyWarp {
  /**
   * The score's second a movement second performs.
   * Parameter t: The movement's seconds into the step.
   * Returns: The score's seconds into the step.
   */
  score(t: number): number;

  /**
   * The movement's second at which a score second is performed.
   * Parameter t: The score's seconds into the step.
   * Returns: The movement's seconds into the step.
   */
  performed(t: number): number;
}

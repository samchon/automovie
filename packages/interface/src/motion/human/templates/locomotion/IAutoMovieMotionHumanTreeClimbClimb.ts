/**
 * Climb from the ground to stand on a branch.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTreeClimbClimb {
  /** Discriminant: a climb. */
  kind: "climb";

  /** Subject of the tree prop. */
  tree: string;

  /**
   * The branch stood on at the end, from 0, the lowest.
   *
   * @multipleOf 1
   * @minimum 0
   */
  branch: number;
}

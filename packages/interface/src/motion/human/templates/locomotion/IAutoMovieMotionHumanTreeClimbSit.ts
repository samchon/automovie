/**
 * Sit astride the branch stood on.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTreeClimbSit {
  /** Discriminant: a sit. */
  kind: "sit";

  /** Subject of the tree prop. */
  tree: string;

  /**
   * The branch stood on and then sat astride, from 0.
   *
   * @minimum 0
   * @multipleOf 1
   */
  branch: number;
}

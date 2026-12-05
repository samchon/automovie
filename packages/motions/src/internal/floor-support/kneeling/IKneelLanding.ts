/**
 * The hips' landed heights, once they are known: on the step's own
 * trajectory, and on the balance trajectory.
 */
export interface IKneelLanding {
  /**
   * The height on the step's own trajectory, metres, or undefined before it
   * is read.
   */
  key: number | undefined;

  /**
   * The height on the balance trajectory, metres, or undefined before it is
   * read.
   */
  balanced: number | undefined;
}

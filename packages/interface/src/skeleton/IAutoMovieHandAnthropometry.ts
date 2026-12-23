/**
 * Data and callback contracts shared by the HandAnthropometry operations.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export namespace IAutoMovieHandAnthropometry {
  /** One joint's caliper breadth and tape girth, mm. */
  export interface IJoint {
    /** Breadth across the joint, mm. */
    breadth: number;

    /** Circumference round the joint, mm. */
    girth: number;
  }
}

import type { IAutoMovieRigAxis } from "../rig/IAutoMovieRigAxis";

/**
 * Angles that are read of a joint and move nothing.
 *
 * A shape can follow the bend of a joint that turns as a ball or by several axes about one
 * direction. The whole turn of the child from the frame of the joint is then read as turns about
 * these axes, one after the other. They need not be square to each other. A coordinate names the
 * reading as `of` and one of its axes as `axis`.
 */
export interface IAutoMovieSkinReading {
  /** Id among the joints, shares and channels of the rig. */
  readonly id: string;

  /** Id of the joint that is read. */
  readonly joint: string;

  /**
   * The turning axes in the frame of the joint, from parent to child. Three axes read a turn in
   * two ways, and the one that keeps to the ranges and lies nearer to the rest counts.
   *
   * @minItems 1
   * @maxItems 3
   */
  readonly axes: readonly IAutoMovieRigAxis[];
}

import type { IGroundSlope } from "./IGroundSlope";

/** The ground before grading, prepared for any point. */
export interface IGroundRelief {
  /** Read its height and climb at a world point. */
  readonly at: (x: number, z: number) => IGroundSlope;

  /**
   * An upper bound on how fast its climb changes along any direction, for each
   * metre; 0 for a plane.
   */
  readonly curvature: number;
  /** Local climb spread for relief with creases. */
  readonly bend?: (corners: readonly number[], radius: number) => number;
}

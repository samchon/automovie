import type { QuadrupedProportion } from "./QuadrupedProportion";

/** The neck, fractions of the height at the withers. */
export interface IQuadrupedProportionsNeck {
  /** The neck's root below the back. */
  root: number;

  /** The neck bar's radius. */
  radius: QuadrupedProportion;

  /**
   * How far along the neck its coat passes into the trunk and into the head; the
   * radius when absent. A neck shorter than two radii states less.
   */
  blend?: QuadrupedProportion;
}

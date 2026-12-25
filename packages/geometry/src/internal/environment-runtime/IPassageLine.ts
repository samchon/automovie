import type { IAutoMovieEnvironmentPlanPoint } from "@automovie/interface";

/** A line across a leg of a way, in the axes of the leg: +Z along it, +X to its right. */
export interface IPassageLine {
  /** Where it meets the left border, metres. */
  readonly left: IAutoMovieEnvironmentPlanPoint;

  /** Where it meets the right border, metres. A turn sets it aslant. */
  readonly right: IAutoMovieEnvironmentPlanPoint;

  /** Half of the clear width there, metres. */
  readonly half: number;

  /** Height above the first end of the way, metres. */
  readonly y: number;
}

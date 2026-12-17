import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** A run as long as its steps need, from the foot in one direction. */
export interface IAutoMovieEnvironmentStairRunGoing {
  /** Discriminator. */
  type: "going";

  /** The foot. */
  from: IAutoMovieEnvironmentPlanPoint;

  /** Direction of climb about `+Y`, degrees: 0 along `+Z`, 90 along `+X`. */
  heading: number;

  /**
   * Depth of one step along the run, metres.
   *
   * @exclusiveMinimum 0
   */
  going: number;
}

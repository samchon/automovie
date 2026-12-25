import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";
import type { IAutoMovieEnvironmentStairStop } from "./IAutoMovieEnvironmentStairStop";

/**
 * A run between two points, straight or over further ones. The length of its middle
 * that is not level, divided by the steps, is the going.
 */
export interface IAutoMovieEnvironmentStairRunBetween {
  /** Discriminator. */
  type: "between";

  /** The foot. */
  from: IAutoMovieEnvironmentPlanPoint;

  /** The head. */
  to: IAutoMovieEnvironmentPlanPoint;

  /**
   * The places that it goes over in turn from the foot to the head. The steps share
   * out over the parts between them by their length. Where these leave no room for
   * the landings and bends, the flight has none, with a finding. Absent, it goes
   * straight.
   */
  over?: readonly IAutoMovieEnvironmentStairStop[];
}

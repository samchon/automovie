import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** A run between two points, whose length divided by the steps is the going. */
export interface IAutoMovieEnvironmentStairRunBetween {
  /** Discriminator. */
  type: "between";

  /** The foot. */
  from: IAutoMovieEnvironmentPlanPoint;

  /** The head. */
  to: IAutoMovieEnvironmentPlanPoint;
}

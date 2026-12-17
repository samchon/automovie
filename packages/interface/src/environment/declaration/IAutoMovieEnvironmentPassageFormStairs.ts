import type { IAutoMovieEnvironmentSteps } from "./IAutoMovieEnvironmentSteps";

/** A flight of equal steps. */
export interface IAutoMovieEnvironmentPassageFormStairs {
  /** Discriminator. */
  type: "stairs";

  /** Its steps. */
  steps: IAutoMovieEnvironmentSteps;
}

import type { IAutoMovieEnvironmentSteps } from "./IAutoMovieEnvironmentSteps";

/**
 * A flight of equal steps, each solid down to the height of the lower end. Ends
 * at one height are refused.
 */
export interface IAutoMovieEnvironmentPassageFormStairs {
  /** Discriminator. */
  type: "stairs";

  /** Its steps. */
  steps: IAutoMovieEnvironmentSteps;
}

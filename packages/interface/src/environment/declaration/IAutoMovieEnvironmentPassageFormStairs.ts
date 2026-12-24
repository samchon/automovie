import type { IAutoMovieEnvironmentSteps } from "./IAutoMovieEnvironmentSteps";

/**
 * A flight of equal steps, each solid down to the height of the lower end. Between
 * ends at one height there is no flight, and it is left out with a finding.
 */
export interface IAutoMovieEnvironmentPassageFormStairs {
  /** Discriminator. */
  type: "stairs";

  /** Its steps. */
  steps: IAutoMovieEnvironmentSteps;
}

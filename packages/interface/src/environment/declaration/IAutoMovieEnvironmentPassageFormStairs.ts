import type { IAutoMovieEnvironmentSteps } from "./IAutoMovieEnvironmentSteps";

/**
 * A flight of equal steps between each two neighbouring places at different
 * heights, solid down to the lowest height of the passage. Between two at one
 * height the way is level. Where all are at one height there is no flight, and the
 * passage is left out with a finding.
 */
export interface IAutoMovieEnvironmentPassageFormStairs {
  /** Discriminator. */
  type: "stairs";

  /** The steps of each flight. */
  steps: IAutoMovieEnvironmentSteps;
}

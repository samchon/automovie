import type { IAutoMovieEnvironmentSteps } from "./IAutoMovieEnvironmentSteps";

/**
 * A flight of equal steps between each two neighbouring places at different
 * heights, solid down to the lowest height of the passage unless a `thickness` is
 * stated. Their going is measured along the middle of the way. Between two at one
 * height the way is level. Where all are at one height there is no flight, and the
 * passage is left out with a finding.
 */
export interface IAutoMovieEnvironmentPassageFormStairs {
  /** Discriminator. */
  type: "stairs";

  /** The steps of each flight. */
  steps: IAutoMovieEnvironmentSteps;

  /**
   * Height from the underside of each step to its top, metres. A flight whose steps
   * touch needs more than one riser. State it where the way goes over itself, or
   * where something is to stand or pass below.
   *
   * @exclusiveMinimum 0
   */
  thickness?: number;
}

import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";

/**
 * A frame that travels a planned trajectory: samples of its origin at film
 * seconds (a steered trajectory or a manoeuvred wheel), read between them linearly, its heading the samples' own
 * when they carry one, else the direction it moves in, kept while it stands.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFormationTrajectory {
  /** The discriminator. */
  kind: "trajectory";

  /**
   * The origin at film seconds, at least two, in time order; held at the
   * ends.
   *
   * @minItems 2
   */
  samples: readonly IAutoMovieMotionHumanFormation.ISample[];
}

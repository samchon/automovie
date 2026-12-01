import type { IAutoMovieMotionHumanFormation } from "./IAutoMovieMotionHumanFormation";

/**
 * A frame that travels a planned trajectory: samples of its origin at film
 * seconds (a steered trajectory, `HumanCrowd.steer`, or a wheel,
 * `manoeuvreWheel`), read between them linearly, its heading the samples' own
 * when they carry one, else the direction it moves in, kept while it stands.
 */
export interface IAutoMovieMotionHumanFormationTrajectory {
  /** The discriminator. */
  kind: "trajectory";

  /**
   * The origin at film seconds, at least two, in time order; held at the
   * ends.
   */
  samples: readonly IAutoMovieMotionHumanFormation.ISample[];
}

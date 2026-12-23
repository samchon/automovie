import type { IAutoMovieMotionHumanWalkGait } from "../templates/locomotion/IAutoMovieMotionHumanWalkGait";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * A profile's gait and proportions (`AutoMovieMotionHumanVariation.profile`).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanVariationProfiled {
  /** The gait, as `AutoMovieMotionHumanBase.travel` takes one. */
  gait: IAutoMovieMotionHumanWalkGait;

  /** Forward trunk stoop while standing and walking, degrees. */
  stoop: number;

  /** Step width between the heels' tracks, metres. */
  width: number;

  /** Comfortable walking speed, metres per second. */
  speed: number;

  /** Each measure's share of stature, dimensionless. */
  proportions: IAutoMovieMotionHumanVariation.IProportions;

  /** The measured values drawn, for the plan's report. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

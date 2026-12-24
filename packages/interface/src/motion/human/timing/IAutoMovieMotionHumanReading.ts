import type { IAutoMovieMotionHumanVariation } from "../authoring/IAutoMovieMotionHumanVariation";

/**
 * How fast a performer reads another's movement: an ex-Gaussian reaction time,
 * less the lead an expert takes from the preparation.
 *
 * Every range is in seconds.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanReading {
  /** The mean of the reaction's normal part. */
  mean: IAutoMovieMotionHumanVariation.IRange;

  /** The standard deviation of the normal part. */
  deviation: IAutoMovieMotionHumanVariation.IRange;

  /** The mean of the exponential tail. */
  tail: IAutoMovieMotionHumanVariation.IRange;

  /** The lead the preparation gives. */
  lead: IAutoMovieMotionHumanReading.ILead;
}

export namespace IAutoMovieMotionHumanReading {
  /** The least and the greatest lead. */
  export interface ILead {
    /** The least lead. */
    least: IAutoMovieMotionHumanVariation.IRange;

    /** The greatest lead. */
    most: IAutoMovieMotionHumanVariation.IRange;
  }
}

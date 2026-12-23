/**
 * A default's value pending a measurement.
 *
 * @todo Waits for the engine's constraint solver to share a reach by joint
 *   limits, masses and priorities. Then each value stands in the declaration
 *   that uses it, with its unit and source.
 */
export interface IAutoMovieMotionHumanDefaultProvisional {
  /** The variant. */
  type: "provisional";

  /** The measurement that would settle it. */
  missing: string;
}

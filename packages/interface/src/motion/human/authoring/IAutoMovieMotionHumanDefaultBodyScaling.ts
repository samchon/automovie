/**
 * A default scaled by the body it is read for: a length by the body's stature
 * relative to the reference body the value was measured on.
 *
 * @todo Waits for the engine's constraint solver to share a reach by joint
 *   limits, masses and priorities. Then each value stands in the declaration
 *   that uses it, with its unit and source.
 */
export interface IAutoMovieMotionHumanDefaultBodyScaling {
  /** The variant. */
  type: "body";
}

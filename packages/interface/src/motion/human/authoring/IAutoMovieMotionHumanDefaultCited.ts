/**
 * A default's value taken from a study.
 *
 * @todo Waits for the engine's constraint solver to share a reach by joint
 *   limits, masses and priorities. Then each value stands in the declaration
 *   that uses it, with its unit and source.
 */
export interface IAutoMovieMotionHumanDefaultCited {
  /** The variant. */
  type: "cited";

  /** Author, year and table or figure. */
  citation: string;
}

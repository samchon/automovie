/**
 * One performer of a group that travels on foot.
 *
 * The compiler takes the performer's leg length and shoulder breadth from their
 * own body, and their skill and attributes from the performer the subject names.
 * Every draw is keyed by the subject, so another member changes none of this
 * one's.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionSpacingWalker {
  /** The performer's subject id. They set out from their starting place. */
  readonly subject: string;
}

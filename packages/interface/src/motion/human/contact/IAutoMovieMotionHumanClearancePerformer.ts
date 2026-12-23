/**
 * A clearance subject: another performer's colliders.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanClearancePerformer {
  /** The variant's tag. */
  type: "performer";

  /** The performer. */
  subject: string;
}

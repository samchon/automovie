import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/**
 * A clearance subject: bones of the performer's own body.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanClearanceOwn {
  /** The variant's tag. */
  type: "own";

  /** The bones. */
  bones: readonly AutoMovieHumanoidBone[];
}

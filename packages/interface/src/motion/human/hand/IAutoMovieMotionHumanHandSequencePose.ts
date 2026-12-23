import type { IAutoMovieMotionHumanHeldWork } from "../templates/interaction/IAutoMovieMotionHumanHeldWork";

/**
 * A digit's joint angles at a sequence key, with no contact.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandSequencePose {
  /** The variant's tag. */
  type: "pose";

  /** The digit. */
  digit: IAutoMovieMotionHumanHeldWork.Digit;

  /** Flexion from the knuckle to the tip, clinical degrees. */
  flexion: readonly [number, number, number];

  /** Abduction at the knuckle, clinical degrees; 0 when absent. */
  spread?: number;
}

/**
 * A mechanism turned right-handed about the target's +Y through its origin (a
 * knob, a key).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanGripTurn {
  /** The variant's tag. */
  type: "turn";

  /** The turn, degrees, right-handed about +Y; negative turns back. */
  angle: number;
}

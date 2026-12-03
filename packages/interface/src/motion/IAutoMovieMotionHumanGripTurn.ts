/**
 * A mechanism turned right-handed about the target's +Y through its origin (a
 * knob, a key).
 */
export interface IAutoMovieMotionHumanGripTurn {
  /** The variant's tag. */
  type: "turn";

  /** The turn, degrees, right-handed about +Y; negative turns back. */
  angle: number;
}

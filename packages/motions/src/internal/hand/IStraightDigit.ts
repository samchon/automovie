import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A straight digit in the hand's kept world rotation. */
export interface IStraightDigit {
  /** The surface that presses. */
  digit: IAutoMovieMotionHumanHand.DigitSurface;

  /** From its first joint to its surface, metres. */
  length: number;

  /** Its unit direction. */
  along: IAutoMovieVector3;

  /** From the wrist to its surface, metres. */
  surface: IAutoMovieVector3;
}

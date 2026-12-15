import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/** Where a voiced note is played. */
export interface IAutoMovieMotionHumanHandVoicedNote {
  /** The hand that presses or stops it. */
  side: AutoMovieHumanSide;

  /** The digit; absent for an open string. */
  digit?: IAutoMovieMotionHumanHand.DigitSurface;

  /** The site it is played on. */
  site: string;

  /** The fret stopped, 0 for an open string; only on a fretted instrument. */
  fret?: number;
}

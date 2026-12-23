import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/** One finger of a chord. */
export interface IGuitarStop {
  readonly digit: IAutoMovieMotionHumanHand.DigitSurface;

  /** The string, 1 for the highest. */
  readonly string: number;

  /** Frets above the fret of the chord. */
  readonly above: number;
}

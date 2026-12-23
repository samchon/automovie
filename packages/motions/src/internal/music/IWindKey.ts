import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/** One key or valve of a wind instrument and the finger on it. */
export interface IWindKey {
  readonly digit: IAutoMovieMotionHumanHand.DigitSurface;

  /** The site of the key on the instrument. */
  readonly site: string;

  /** The joint of the instrument that goes down with the finger; the key stays where it is when absent. */
  readonly drive?: string;
}

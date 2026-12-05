import type { AutoMovieHumanDigit, IAutoMovieMotionHumanHand } from "@automovie/interface";

export interface IInstrumentDigit {
  digit: AutoMovieHumanDigit;
  surface: IAutoMovieMotionHumanHand.DigitSurface;
}

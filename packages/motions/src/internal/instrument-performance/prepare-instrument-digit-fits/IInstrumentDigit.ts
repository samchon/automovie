import type {
  AutoMovieHumanDigit,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** A digit and the surface of it that touches the instrument. */
export interface IInstrumentDigit {
  digit: AutoMovieHumanDigit;
  surface: IAutoMovieMotionHumanHand.DigitSurface;
}

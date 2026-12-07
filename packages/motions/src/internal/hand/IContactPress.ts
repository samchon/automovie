import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** A contact as pressed: its hand, its site and its place in the sequence. */
export interface IContactPress extends IAutoMovieMotionHumanHand.IPressSite {
  note: number;
  side: AutoMovieHumanSide;
  digit?: IAutoMovieMotionHumanHand.DigitSurface;
}

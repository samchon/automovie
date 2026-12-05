import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** One key's finger: the hand, the digit's tip and the finger's home key. */
export interface IHumanTypingFinger {
  /** The hand. */
  side: AutoMovieHumanSide;
  /** The striking digit's tip. */
  digit: IAutoMovieMotionHumanHand.DigitSurface;
  /** The key the finger rests on between strokes. */
  home: string;
}

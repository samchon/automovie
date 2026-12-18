import type { AutoMovieHumanSide } from "@automovie/interface";

/** A hand that must be free. */
export interface IAdmitHumanEntryFreeHand {
  /** The hand. */
  side: AutoMovieHumanSide;

  /** The template's input that chose the hand. */
  axis: string;
}

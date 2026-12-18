import type { AutoMovieHumanSide } from "@automovie/interface";

/** A prop a hand must hold. */
export interface IAdmitHumanEntryHeld {
  /** The prop's subject. */
  prop: string;

  /** The hand that must hold it; either when absent. */
  side?: AutoMovieHumanSide;

  /** The template's input that named the prop. */
  axis: string;
}

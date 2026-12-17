import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/** Held in a performer's hand. */
export interface IAutoMovieMotionHumanCustodyHand {
  /** The variant's tag: `hand`. */
  type: "hand";
  /** The performer; the acting performer when absent. */
  subject?: string;
  /** The hand. */
  side: AutoMovieHumanSide;
}

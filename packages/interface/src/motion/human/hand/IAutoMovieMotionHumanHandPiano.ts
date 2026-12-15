import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/** A single melodic line on a piano keyboard, for one hand. */
export interface IAutoMovieMotionHumanHandPiano {
  /** The variant's tag. */
  type: "piano";
  /** The hand. */
  side: AutoMovieHumanSide;
  /** The notes in time order. */
  notes: readonly IAutoMovieMotionHumanHand.INote[];
}

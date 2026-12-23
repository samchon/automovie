import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/**
 * Held in a performer's hand.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyHand {
  /** The variant's tag: `hand`. */
  type: "hand";
  /** The performer; the acting performer when absent. */
  subject?: string;
  /** The hand. */
  side: AutoMovieHumanSide;
}

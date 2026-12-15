import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/**
 * Presses on a prop's sites in order (a panel's buttons, a lock's
 * keys), each pressed by the digit that keeps the wrist's travel between
 * one hand's consecutive presses least.
 */
export interface IAutoMovieMotionHumanHandSites {
  /** The variant's tag. */
  type: "sites";
  /** The hand for a contact that names none; the right when absent. */
  side?: AutoMovieHumanSide;
  /** The contacts in time order. */
  contacts: readonly IAutoMovieMotionHumanHand.ISiteContact[];
}

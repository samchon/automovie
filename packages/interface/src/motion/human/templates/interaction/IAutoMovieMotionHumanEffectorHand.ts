import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHand } from "../../hand/IAutoMovieMotionHumanHand";

/** A hand surface. */
export interface IAutoMovieMotionHumanEffectorHand {
  /** The variant's tag. */
  type: "hand";
  /** The hand. */
  side: AutoMovieHumanSide;
  /** The surface; the palm centre when absent. */
  surface?: IAutoMovieMotionHumanHand.Surface;
}

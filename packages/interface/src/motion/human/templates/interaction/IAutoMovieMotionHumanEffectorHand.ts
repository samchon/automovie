import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanHand } from "../../hand/IAutoMovieMotionHumanHand";

/**
 * A hand surface.
 *
 * The surface's outward normal is the effector frame's +Y and its forward the
 * frame's +Z. On the grip socket of an arm's `hang` or `carry` place, on the
 * performer's own palm sockets, and on targets taking their axes, the forward
 * lies on the target's +X instead, the socket's own forward. An `offset`,
 * `turn` or `surfacePatch` inherits this convention from its source frame.
 * A `between` target inherits it from the endpoint supplying its axes.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanEffectorHand {
  /** The variant's tag. */
  type: "hand";
  /** The hand. */
  side: AutoMovieHumanSide;
  /** The surface; the palm centre when absent. */
  surface?: IAutoMovieMotionHumanHand.Surface;
}

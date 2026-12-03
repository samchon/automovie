import type { IAutoMovieMotionChain } from "./IAutoMovieMotionChain";

/**
 * Forward and backward reaching (FABRIK, Aristidou and Lasenby 2011), for a
 * chain of any length: a spine, a neck, a tail, a leg of three links. It
 * moves every link a little, so it suits chains that bend along their
 * length.
 */
export interface IAutoMovieMotionChainFabrik
  extends IAutoMovieMotionChain.ISolver {
  /** The variant. */
  type: "fabrik";
}

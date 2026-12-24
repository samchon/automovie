import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { IHeldFrame } from "./IHeldFrame";

/**
 * One side of a relation.
 *
 * Its frame is rigid in one link or in the world, or it moves in its links. One that moves
 * has no link and no site of its own, and its place in a link is that of the link.
 */
export interface IRelationSide extends IHeldFrame {
  /** The frame as the relation names it. */
  readonly frame: IAutoMovieResolvedFrame;

  /** Numbers of the bodies whose links place it. */
  readonly bodies: readonly number[];

  /** Whether a rule finds it anew at each second. */
  readonly slides: boolean;
}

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

  /**
   * Numbers of the bodies whose links place it at the second of the frame itself.
   *
   * Of a common mass they are the named ones, and with `weighed` also those that these carry.
   */
  readonly bodies: readonly number[];

  /** All bodies that a common mass weighs for it, also at other seconds. Absent, no mass was completed. */
  readonly weighed?: readonly number[];

  /** Whether a rule finds it anew at each second. */
  readonly slides: boolean;
}

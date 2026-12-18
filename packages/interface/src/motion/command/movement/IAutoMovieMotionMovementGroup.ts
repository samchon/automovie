import type { IAutoMovieMotionSpacing } from "./IAutoMovieMotionSpacing";

/** Entities that keep their spacing from one another as they travel. */
export interface IAutoMovieMotionMovementGroup {
  /** The group. */
  readonly type: "group";

  /** Who travels, and what keeps them apart and together. */
  readonly spacing: IAutoMovieMotionSpacing;
}

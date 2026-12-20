import type { IAutoMovieVector3 } from "@automovie/interface";

/** The line of an extent, in the joint's or site's own frame. */
export interface IAffordanceOutline {
  /** Whether the last corner joins the first. */
  readonly closed: boolean;

  /** The corners, metres; the two ends of a line that is not closed. */
  readonly corners: readonly IAutoMovieVector3[];
}

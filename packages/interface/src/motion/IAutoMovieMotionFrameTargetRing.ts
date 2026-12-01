import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * A point on a ring's edge, read at the same second: where a hand takes a rim.
 * Its +Y points out of the ring from its centre, its +Z along the edge.
 *
 * @todo Not implemented: reading it throws until its body lands.
 */
export interface IAutoMovieMotionFrameTargetRing {
  /** The variant. */
  type: "ring";

  /** The ring's centre, +Y its axis; a site's aperture is its diameter. */
  of: IAutoMovieMotionFrameTarget;

  /** The share round the ring from `of`'s +X toward its +Z, 0 to 1. */
  share: number;

  /** The ring's radius, metres; half the site's aperture when absent. */
  radius?: number;
}

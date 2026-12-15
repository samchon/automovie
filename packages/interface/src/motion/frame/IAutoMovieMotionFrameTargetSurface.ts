import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * The support surface under a world point: the frame at the point where the
 * point's vertical meets the floor, terrain or deck, its +Y the surface's
 * normal.
 */
export interface IAutoMovieMotionFrameTargetSurface {
  /** The variant. */
  type: "surface";

  /** The point whose vertical meets the surface, world metres. */
  under: IAutoMovieVector3;
}

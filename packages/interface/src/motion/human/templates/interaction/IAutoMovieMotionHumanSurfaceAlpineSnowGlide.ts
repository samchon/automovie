import type { IAutoMovieMotionHumanSurface } from "./IAutoMovieMotionHumanSurface";

/** A snow glide with an alpine edge change. */
export interface IAutoMovieMotionHumanSurfaceAlpineSnowGlide
  extends IAutoMovieMotionHumanSurface.ISnowGlideBase {
  /** Discriminant of the alpine glide. */
  type: "alpine";

  /** An alpine change between opposing ski edges during the glide. */
  edgeTransfer: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer;

  /** Never present: an alpine glide has no pole stroke. */
  nordic?: never;
}

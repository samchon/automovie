import type { IAutoMovieMotionHumanSurface } from "./IAutoMovieMotionHumanSurface";

/**
 * A snow glide with an alpine edge change.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSurfaceAlpineSnowGlide
  extends IAutoMovieMotionHumanSurface.ISnowGlideBase {
  /** Discriminant of the alpine glide. */
  type: "alpine";

  /** An alpine change between opposing ski edges during the glide. */
  edgeTransfer: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer;

  /** Never present: an alpine glide has no pole stroke. */
  nordic?: never;
}

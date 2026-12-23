import type { IAutoMovieMotionHumanSurface } from "./IAutoMovieMotionHumanSurface";

/**
 * A snow glide with no edge change and no pole stroke.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSurfacePlainSnowGlide
  extends IAutoMovieMotionHumanSurface.ISnowGlideBase {
  /** Discriminant of the plain glide. */
  type: "plain";

  /** Never present: a plain glide changes no edges. */
  edgeTransfer?: never;

  /** Never present: a plain glide has no pole stroke. */
  nordic?: never;
}

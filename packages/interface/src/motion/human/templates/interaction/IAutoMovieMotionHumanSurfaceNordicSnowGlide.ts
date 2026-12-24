import type { IAutoMovieMotionHumanSurface } from "./IAutoMovieMotionHumanSurface";

/**
 * A snow glide with a Nordic pole stroke and kick.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSurfaceNordicSnowGlide
  extends IAutoMovieMotionHumanSurface.ISnowGlideBase {
  /** Discriminant of the Nordic glide. */
  type: "nordic";

  /** A Nordic pole stroke and its opposite ski kick. */
  nordic: IAutoMovieMotionHumanSurface.INordicStroke;

  /** Never present: a Nordic glide changes no alpine edges. */
  edgeTransfer?: never;
}

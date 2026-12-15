import type { IAutoMovieMotionHumanSurface } from "./IAutoMovieMotionHumanSurface";

/** A snow glide with a Nordic pole stroke and kick. */
export interface IAutoMovieMotionHumanSurfaceNordicSnowGlide
  extends IAutoMovieMotionHumanSurface.ISnowGlideBase {
  /** Discriminant of the Nordic glide. */
  type: "nordic";

  /** A Nordic pole stroke and its opposite ski kick. */
  nordic: IAutoMovieMotionHumanSurface.INordicStroke;

  /** Never present: a Nordic glide changes no alpine edges. */
  edgeTransfer?: never;
}

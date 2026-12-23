import type { IAutoMovieMotionHumanSurfaceNordicSnowGlide } from "./IAutoMovieMotionHumanSurfaceNordicSnowGlide";

/**
 * A Nordic glide saved before the technique was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSurfaceSavedNordicSnowGlide extends Omit<
  IAutoMovieMotionHumanSurfaceNordicSnowGlide,
  "type"
> {
  /** Absent: the supplied `nordic` identifies the Nordic glide. */
  type?: never;
}

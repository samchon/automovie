import type { IAutoMovieMotionHumanSurfacePlainSnowGlide } from "./IAutoMovieMotionHumanSurfacePlainSnowGlide";

/**
 * A plain glide saved before the technique was tagged.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanSurfaceSavedPlainSnowGlide extends Omit<
  IAutoMovieMotionHumanSurfacePlainSnowGlide,
  "type"
> {
  /** Absent: neither `edgeTransfer` nor `nordic` marks a plain glide. */
  type?: never;
}

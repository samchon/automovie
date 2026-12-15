import type { IAutoMovieMotionHumanSurfaceNordicSnowGlide } from "./IAutoMovieMotionHumanSurfaceNordicSnowGlide";

/** A Nordic glide saved before the technique was tagged. */
export interface IAutoMovieMotionHumanSurfaceSavedNordicSnowGlide extends Omit<
  IAutoMovieMotionHumanSurfaceNordicSnowGlide,
  "type"
> {
  /** Absent: the supplied `nordic` identifies the Nordic glide. */
  type?: never;
}

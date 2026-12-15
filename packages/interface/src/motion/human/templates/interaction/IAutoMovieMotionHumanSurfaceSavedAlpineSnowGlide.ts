import type { IAutoMovieMotionHumanSurfaceAlpineSnowGlide } from "./IAutoMovieMotionHumanSurfaceAlpineSnowGlide";

/** An alpine glide saved before the technique was tagged. */
export interface IAutoMovieMotionHumanSurfaceSavedAlpineSnowGlide extends Omit<
  IAutoMovieMotionHumanSurfaceAlpineSnowGlide,
  "type"
> {
  /** Absent: the supplied `edgeTransfer` identifies the alpine glide. */
  type?: never;
}

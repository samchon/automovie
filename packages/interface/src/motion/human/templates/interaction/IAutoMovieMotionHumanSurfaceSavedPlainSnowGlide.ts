import type { IAutoMovieMotionHumanSurfacePlainSnowGlide } from "./IAutoMovieMotionHumanSurfacePlainSnowGlide";

/** A plain glide saved before the technique was tagged. */
export interface IAutoMovieMotionHumanSurfaceSavedPlainSnowGlide extends Omit<
  IAutoMovieMotionHumanSurfacePlainSnowGlide,
  "type"
> {
  /** Absent: neither `edgeTransfer` nor `nordic` marks a plain glide. */
  type?: never;
}

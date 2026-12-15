import type { IAutoMovieMotionHumanSurfaceAlpineSnowGlide } from "./IAutoMovieMotionHumanSurfaceAlpineSnowGlide";
import type { IAutoMovieMotionHumanSurfaceNordicSnowGlide } from "./IAutoMovieMotionHumanSurfaceNordicSnowGlide";
import type { IAutoMovieMotionHumanSurfacePlainSnowGlide } from "./IAutoMovieMotionHumanSurfacePlainSnowGlide";

/** A snow glide by its tagged technique. */
export type IAutoMovieMotionHumanSurfaceSnowGlide =
  | IAutoMovieMotionHumanSurfacePlainSnowGlide
  | IAutoMovieMotionHumanSurfaceAlpineSnowGlide
  | IAutoMovieMotionHumanSurfaceNordicSnowGlide;

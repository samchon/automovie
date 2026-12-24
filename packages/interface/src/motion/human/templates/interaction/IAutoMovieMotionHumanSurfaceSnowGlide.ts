import type { IAutoMovieMotionHumanSurfaceAlpineSnowGlide } from "./IAutoMovieMotionHumanSurfaceAlpineSnowGlide";
import type { IAutoMovieMotionHumanSurfaceNordicSnowGlide } from "./IAutoMovieMotionHumanSurfaceNordicSnowGlide";
import type { IAutoMovieMotionHumanSurfacePlainSnowGlide } from "./IAutoMovieMotionHumanSurfacePlainSnowGlide";

/**
 * A snow glide by its tagged technique.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanSurfaceSnowGlide =
  | IAutoMovieMotionHumanSurfacePlainSnowGlide
  | IAutoMovieMotionHumanSurfaceAlpineSnowGlide
  | IAutoMovieMotionHumanSurfaceNordicSnowGlide;

import type { IAutoMovieMotionGroundLayer } from "./IAutoMovieMotionGroundLayer";
import type { IAutoMovieMotionGroundPlane } from "./IAutoMovieMotionGroundPlane";

/** Terrain selected for movement and support queries. */
export type IAutoMovieMotionGroundSource =
  | IAutoMovieMotionGroundLayer
  | IAutoMovieMotionGroundPlane;

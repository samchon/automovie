import type { IAutoMovieVector3 } from "@automovie/interface";

import { FORWARD } from "../reference-frames/FORWARD";
import { UP } from "../reference-frames/UP";

/**
 * Two independent axes exposed by the bicycle's rigid frame.
 */
export const BICYCLE_ORIENTATION_AXES: readonly IAutoMovieVector3[] = [
  UP,
  FORWARD,
];

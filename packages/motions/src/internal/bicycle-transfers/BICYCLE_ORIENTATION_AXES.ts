import type { IAutoMovieVector3 } from "@automovie/interface";
import { UP } from "../reference-frames/UP";
import { FORWARD } from "../reference-frames/FORWARD";

/**
 * Two independent axes exposed by the bicycle's rigid frame.
 */
export const BICYCLE_ORIENTATION_AXES: readonly IAutoMovieVector3[] = [
  UP,
  FORWARD,
];

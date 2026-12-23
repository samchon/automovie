import type { AutoMovieInspectionDepthPreset } from "./AutoMovieInspectionDepthPreset";
import type { IAutoMovieDepthRange } from "./IAutoMovieDepthRange";

/**
 * How the `depth` shade maps camera-space distance to grey: a preset, or a
 * range in metres that fits the scene.
 */
export type AutoMovieInspectionDepth =
  | AutoMovieInspectionDepthPreset
  | IAutoMovieDepthRange;

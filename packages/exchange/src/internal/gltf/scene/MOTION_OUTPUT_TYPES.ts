import type { AutoMovieMotionTargetPath } from "./AutoMovieMotionTargetPath";

/**
 * Accessor shape each target path's output must use.
 */
export const MOTION_OUTPUT_TYPES: Readonly<
  Record<AutoMovieMotionTargetPath, "SCALAR" | "VEC3" | "VEC4">
> = {
  translation: "VEC3",
  rotation: "VEC4",
  scale: "VEC3",
  weights: "SCALAR",
};

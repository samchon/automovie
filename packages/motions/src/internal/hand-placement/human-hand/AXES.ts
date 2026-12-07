import type { AutoMovieMotionHumanHandAxis } from "@automovie/interface";

/**
 * The axes of Axis, as data.
 */
export const AXES = [
  "out",
  "in",
  "up",
  "down",
  "forward",
  "back",
] as const satisfies readonly NonNullable<AutoMovieMotionHumanHandAxis>[];

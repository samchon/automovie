import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * The hand shapes of Shape, as data.
 */
export const SHAPES = [
  "relaxed",
  "flat",
  "point",
  "fist",
  "bridge",
] as const satisfies readonly NonNullable<IAutoMovieMotionHumanHand.Shape>[];

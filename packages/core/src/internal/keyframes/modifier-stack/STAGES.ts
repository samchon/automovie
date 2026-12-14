import type { IAutoMovieMotionModifier } from "@automovie/interface";

/** The stages in run order (`IAutoMovieMotionModifier.Stage`). */
export const STAGES: readonly IAutoMovieMotionModifier.Stage[] = [
  "warp",
  "balance",
  "aim",
  "reach",
  "clear",
  "layer",
  "limit",
  "contact",
];

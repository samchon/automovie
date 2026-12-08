import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * The kinds that bear the body's weight when no `load` says otherwise.
 */
export const BEARING: readonly IAutoMovieMotionHumanContactWindow["kind"][] =
  ["plant", "pivot", "seat", "lie", "bear"];

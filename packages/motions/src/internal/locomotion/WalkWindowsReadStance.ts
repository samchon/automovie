import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/** A stance's windows, from its first and its last second. */
export type WalkWindowsReadStance = (
  first: number,
  end: number,
) => IAutoMovieMotionHumanContactWindow[];

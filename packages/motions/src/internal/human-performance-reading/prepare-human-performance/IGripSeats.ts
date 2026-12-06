import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

/** Provisional grip seats and displacements that may need the settled hand. */
export interface IGripSeats {
  index: number;
  rebind: readonly (() => void)[];
  unseated: readonly IAutoMovieMotionHumanPerformanceState.IGrip[];
}

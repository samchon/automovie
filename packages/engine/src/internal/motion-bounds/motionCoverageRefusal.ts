import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

/** Refuse speed bounds or a window that do not form a covered interval. */
export function motionCoverageRefusal(
  axis: string,
  value: number,
): IAutoMovieEngineRefusal<"coverage"> {
  return {
    success: false,
    type: "coverage",
    axis,
    value,
    feasible: null,
    fix: "Supply finite nonnegative speed bounds on adjacent spans covering the window.",
  };
}

import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * A time of the fall, the same at every skill, scattered from one fall to the
 * next.
 */
export function timed(
  key: string,
  duration: number,
  missing: string,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `collapse.${key}`,
    novice: duration,
    elite: duration,
    unit: "s",
    axis: "timing",
    scatter: [0.12, 0.1],
    source: { type: "provisional", missing },
  };
}

import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * A size or a time of the give, the same at every skill, scattered from one
 * give to the next. Every one is provisional: the research located no study
 * of a slapped head's rotation.
 */
export function provisional(
  key: string,
  value: number,
  unit: IAutoMovieMotionHumanVariation.IRange["unit"],
  missing: string,
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `give.${key}`,
    novice: value,
    elite: value,
    unit,
    ...(unit === "s" ? { axis: "timing" as const } : {}),
    scatter: [0.2, 0.12],
    source: { type: "provisional", missing },
  };
}

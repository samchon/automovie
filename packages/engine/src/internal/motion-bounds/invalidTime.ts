import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolveContactEventsContinuousInvalidTime,
} from "@automovie/interface";

export function invalidTime(
  value: number | IAutoMovieMotionInterval,
): IAutoMovieResolveContactEventsContinuousInvalidTime {
  return {
    success: false,
    type: "times",
    axis: "time",
    value: typeof value === "number" ? value : { ...value },
    feasible: null,
    fix: "Supply finite seconds in ascending order.",
  };
}

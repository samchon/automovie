import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolveContactEventsContinuousInvalidTime,
} from "@automovie/interface";

/** Locate a query with nonfinite or reversed seconds. */
export function invalidContinuousContactTime(
  value: IAutoMovieMotionInterval | number,
): IAutoMovieResolveContactEventsContinuousInvalidTime {
  return {
    success: false,
    type: "times",
    axis: "time",
    value,
    feasible: null,
    fix: "Supply seconds in ascending order.",
  };
}

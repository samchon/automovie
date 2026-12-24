import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

export function dressingFailure(
  axis: string, value: unknown, reason: string, time?: number,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return { success: false, value: null, errors: [{
    domain: "motion", kind: "affordance", severity: "error", performer: "",
    act: "clothDressing", instance: 0, path: axis, axis, value, feasible: null, reason,
    expected: "independent cloth history and continuous support through both cuff passages",
    fix: "Match each grip and extremity to the displayed garment.",
    ...(time !== undefined && { location: { filmTime: time } }),
  }] };
}

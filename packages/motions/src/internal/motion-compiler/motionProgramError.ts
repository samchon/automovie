import type {
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";

/** Locate a graph finding without invoking an action or reading an environment. */
export function motionProgramError(
  path: string,
  origin: string,
  value: unknown,
  reason: string,
  fix: string,
  occurrence?: IAutoMovieMotionOccurrence,
): IAutoMovieMotionProgramError {
  return {
    domain: "constraint",
    kind: "type",
    severity: "error",
    path,
    value,
    reason,
    expected: fix,
    fix,
    axis: path,
    origin,
    ...(occurrence !== undefined && { occurrence }),
  };
}

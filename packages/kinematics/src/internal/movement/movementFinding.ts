import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionError,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";

export function movementFinding(
  occurrence: IAutoMovieMotionOccurrence,
  axis: string,
  value: unknown,
  reason: string,
  kind: IAutoMovieMotionError.Kind = "parameter",
  cause?: IAutoMovieCompilerFinding,
): IAutoMovieCompilerLocated<IAutoMovieMotionError> {
  const segments = [
    ...occurrence.path,
    ...axis.split("."),
    ...(cause?.segments ?? []),
  ];
  return {
    domain: "motion",
    kind,
    severity: "error",
    segments,
    path: cause?.path || segments.join("."),
    sources: cause?.sources ?? [],
    iterations: occurrence.iterations,
    performer: "",
    act: occurrence.root,
    instance: 0,
    axis,
    value,
    feasible: cause?.feasible ?? null,
    expected: cause?.expected ?? "a supported movement on an admitted rig",
    reason,
    fix: cause?.fix ?? "Check the model, drives and intervals.",
  };
}

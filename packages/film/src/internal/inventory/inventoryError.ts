import type { IAutoMovieConstraintError } from "@automovie/interface";

export function inventoryError(
  path: string, value: unknown, reason: string, kind: IAutoMovieConstraintError["kind"] = "range",
): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    severity: "error",
    kind,
    path,
    value,
    expected: kind === "range"
      ? "A representable nonnegative frame cost"
      : "One unambiguous drawable resource",
    reason,
    fix: kind === "range"
      ? "Check the source dimensions, counts and allocation limits."
      : "Resolve the referenced resource in this subject before measuring the frame.",
  };
}

import type { IAutoMovieGeometryError } from "@automovie/interface";

export function garmentPatternError(
  path: string,
  value: unknown,
  expected: string,
): IAutoMovieGeometryError {
  return {
    domain: "geometry",
    kind: "construction",
    severity: "error",
    path,
    value,
    expected,
    reason: "The panel cannot be cut with this input.",
    fix: "Revise " + path + " to supply " + expected + ".",
  };
}

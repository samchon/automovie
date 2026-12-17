import type { IAutoMovieGeometryError } from "@automovie/interface";

export function layerError(
  path: string,
  value: unknown,
  reason: string,
): IAutoMovieGeometryError {
  return {
    domain: "geometry",
    kind: "surface",
    severity: "error",
    path,
    value,
    expected: reason,
    reason,
    fix: "Revise the layer order, overlap or supplied geometry.",
  };
}

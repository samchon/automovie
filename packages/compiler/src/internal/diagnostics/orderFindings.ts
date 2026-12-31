import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type { IAutoMovieCompilerFinding } from "@automovie/interface";

export function orderFindings(
  a: IAutoMovieCompilerFinding,
  b: IAutoMovieCompilerFinding,
): number {
  return AutoMovieGeometryPlainContentOperations.comparePlainKeys(a.segments, b.segments) || AutoMovieGeometryPlainContentOperations.comparePlainKeys(a.kind, b.kind)
    || AutoMovieGeometryPlainContentOperations.comparePlainKeys(a.expected, b.expected);
}

import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
import type { IAutoMovieCompilerFinding } from "@automovie/interface";


export function orderFindings(
  a: IAutoMovieCompilerFinding,
  b: IAutoMovieCompilerFinding,
): number {
  return Plain.comparePlainKeys(a.segments, b.segments) || Plain.comparePlainKeys(a.kind, b.kind)
    || Plain.comparePlainKeys(a.expected, b.expected);
}

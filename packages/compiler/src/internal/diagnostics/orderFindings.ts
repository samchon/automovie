import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import { compareKeys } from "../content";

export function orderFindings(
  a: IAutoMovieCompilerFinding,
  b: IAutoMovieCompilerFinding,
): number {
  return compareKeys(a.segments, b.segments) || compareKeys(a.kind, b.kind)
    || compareKeys(a.expected, b.expected);
}

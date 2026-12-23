import type { AutoMovieFilmFindingKind, IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

import { filmPath } from "./filmPath";

/** Locate the findings of a shot at the entry, or at the path, that plays it. */
export function playFailure(
  at: number | readonly (string | number)[],
  failure: IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>>,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>> {
  function locate(finding: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>):
    IAutoMovieCompilerFinding<AutoMovieFilmFindingKind> {
    const segments: (string | number)[] =
      [...(typeof at === "number" ? ["entries", at] : at), "shot", ...finding.segments];
    return { ...finding, segments, path: filmPath(segments) };
  }
  return { ...failure, errors: failure.errors.map(locate),
    ...(failure.warnings && { warnings: failure.warnings.map(locate) }) };
}

import type { AutoMovieFilmFindingKind, IAutoMovieCompilerFinding, IAutoMovieResult } from "@automovie/interface";

import { filmPath } from "./filmPath";

export function playFailure(
  index: number,
  failure: IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>>,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>> {
  function locate(finding: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>):
    IAutoMovieCompilerFinding<AutoMovieFilmFindingKind> {
    const segments: (string | number)[] = ["entries", index, "shot", ...finding.segments];
    return { ...finding, segments, path: filmPath(segments) };
  }
  return { ...failure, errors: failure.errors.map(locate),
    ...(failure.warnings && { warnings: failure.warnings.map(locate) }) };
}

import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import { filmFinding } from "./filmFinding";

/** A film finding that another service's finding caused, with its source and its correction. */
export function causedFinding(
  producer: string,
  kind: AutoMovieFilmFindingKind,
  segments: readonly (number | string)[],
  value: unknown,
  cause: IAutoMovieCompilerFinding,
): IAutoMovieCompilerFinding<AutoMovieFilmFindingKind> {
  return {
    ...filmFinding(producer, kind, segments, value, cause.expected, cause.reason, cause.fix),
    severity: cause.severity,
    causes: [cause],
    sources: cause.sources,
    iterations: cause.iterations,
    ...(cause.feasible ? { feasible: cause.feasible } : {}),
  };
}

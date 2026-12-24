import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import { filmPath } from "./filmPath";

export function filmFinding(
  producer: string,
  kind: AutoMovieFilmFindingKind,
  segments: readonly (string | number)[],
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieCompilerFinding<AutoMovieFilmFindingKind> {
  return {
    domain: "compiler",
    severity: "error",
    kind,
    producer,
    path: filmPath(segments),
    segments,
    sources: [],
    iterations: [],
    value,
    expected,
    reason,
    fix,
  };
}

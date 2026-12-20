import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

export function filmFinding(
  producer: string,
  kind: AutoMovieFilmFindingKind,
  segments: readonly (string | number)[],
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieCompilerFinding<AutoMovieFilmFindingKind> {
  let path: string = "$input";
  for (const segment of segments)
    path += typeof segment === "number" ? `[${segment}]` : `.${segment}`;
  return {
    domain: "compiler", severity: "error", kind, producer, path, segments,
    sources: [], iterations: [], value, expected, reason, fix,
  };
}

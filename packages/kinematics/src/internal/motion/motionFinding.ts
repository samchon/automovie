import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

/** Findings remain relative until the enclosing request supplies its source chain. */
export function motionFinding(
  producer: string,
  kind: string,
  segments: readonly (string | number)[],
  value: IAutoMovieCompilerRegistry.IRelative<string>["value"],
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieCompilerRegistry.IRelative<string> {
  return {
    domain: "compiler", severity: "error", producer, kind, path: "", segments,
    value, expected, reason, fix, sources: [], iterations: [],
  };
}

import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** One finding of the compilation at a place of the staging. */
export function stagingFinding(
  finding: Pick<
    IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
    "kind" | "segments" | "value" | "expected" | "reason" | "fix"
  > &
    Partial<Pick<IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>, "severity">>,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  return {
    domain: "compiler",
    producer: "AutoMovieCompilerStagingCompilation.install",
    severity: "error",
    path: "",
    sources: [],
    iterations: [],
    ...finding,
  };
}

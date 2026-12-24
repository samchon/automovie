import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/**
 * One finding of the services that lay, check and fold a movement.
 *
 * @param producer Name of the service as it is registered.
 * @param finding What was asked, what stands against it and what the author can change.
 */
export function leastWorkFinding(
  producer: string,
  finding: Pick<
    IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
    "kind" | "value" | "expected" | "reason" | "fix"
  >,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  return {
    domain: "compiler",
    producer,
    severity: "error",
    segments: [],
    path: "",
    sources: [],
    iterations: [],
    ...finding,
  };
}

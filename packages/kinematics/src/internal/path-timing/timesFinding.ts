import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/**
 * One finding about seconds, speeds or shares of a time.
 *
 * @param producer Name of the service as it is registered.
 * @param finding What was asked, what stands against it and what the author can change.
 */
export function timesFinding(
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

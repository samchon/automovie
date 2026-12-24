import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/**
 * One finding of the engine, with the members that are equal in all of them.
 *
 * @param producer Name of the service as it is registered.
 * @param finding What was asked, what stands against it and what the author can change. It is an
 *   error of the whole request unless it says otherwise.
 */
export function stagedFinding(
  producer: string,
  finding: Pick<Finding, "kind" | "value" | "expected" | "reason" | "fix"> & Partial<Pick<Finding, "segments" | "severity">>,
): Finding {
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

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

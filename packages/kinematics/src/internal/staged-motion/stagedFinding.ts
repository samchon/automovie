import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** One finding about a written motion, an error unless it says otherwise, with the members that are equal in all of them. */
export function stagedFinding(
  producer: string,
  finding: Pick<Finding, "kind" | "segments" | "value" | "expected" | "reason" | "fix"> & Partial<Pick<Finding, "severity">>,
): Finding {
  return {
    domain: "compiler",
    producer,
    severity: "error",
    path: "",
    sources: [],
    iterations: [],
    ...finding,
  };
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

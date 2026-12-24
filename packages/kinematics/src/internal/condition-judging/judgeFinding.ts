import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** One finding about a question to the judge, with the members that all of them share. */
export function judgeFinding(
  producer: string,
  finding: Pick<Finding, "kind" | "segments" | "value" | "expected" | "reason" | "fix">,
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

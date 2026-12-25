import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

/** Refuse a motion to be stored, or bytes to be read, for one reason. */
export function refuseStored(
  finding: Pick<Finding, "producer" | "kind" | "segments" | "value" | "expected" | "reason" | "fix">,
): IAutoMovieResult.IFailure<null, Finding> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "compiler",
        severity: "error",
        path: "",
        sources: [],
        iterations: [],
        ...finding,
      },
    ],
  };
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

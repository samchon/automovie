import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Refuse a request for a way, a place or a curve with one finding.
 *
 * @param producer Name of the service as it is registered.
 * @param finding What was asked, what stands against it and what the author can change.
 * @param segments Path from the staging to what is wrong. Absent, the whole request is.
 */
export function refuseWay(
  producer: string,
  finding: Pick<
    IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
    "kind" | "value" | "expected" | "reason" | "fix"
  >,
  segments: readonly (string | number)[] = [],
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "compiler",
        producer,
        severity: "error",
        segments,
        path: "",
        sources: [],
        iterations: [],
        ...finding,
      },
    ],
  };
}

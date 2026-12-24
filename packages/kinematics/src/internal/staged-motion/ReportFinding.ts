import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** Take one finding, with what differs from one to the next. */
export type ReportFinding = (
  finding: Pick<
    IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
    "kind" | "segments" | "value" | "expected" | "reason" | "fix"
  >,
) => void;

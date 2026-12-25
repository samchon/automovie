import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** Take one finding, with what differs from one to the next. It is an error unless it says otherwise. */
export type ReportFinding = (
  finding: Pick<
    IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
    "kind" | "segments" | "value" | "expected" | "reason" | "fix"
  > &
    Partial<Pick<IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>, "severity">>,
) => void;

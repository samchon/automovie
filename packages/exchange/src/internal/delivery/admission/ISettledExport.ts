import type {
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
} from "@automovie/interface";

/** What of a request can be written, once its faults are told. */
export interface ISettledExport {
  /** The request with a stated fallback at each unusable operand. */
  readonly request: IAutoMovieExportRequest;

  /** The production clock of the report, with every segment the source states. */
  readonly clock: IAutoMovieExportSource.IProduction | null;

  /**
   * Segments of the production in the order of their starts, inside the requested
   * interval. Two of a dissolve overlap, and a gap between two of them stays a gap.
   */
  readonly segments: readonly IAutoMovieExportSource.ISegment[];
}

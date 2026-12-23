import type { IAutoMovieStagingBodyStart } from "../IAutoMovieStagingBodyStart";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieClipFitReport } from "./IAutoMovieClipFitReport";

/** A recording as statements for one body. */
export interface IAutoMovieClipFit {
  /** Relations, ways and keys, to be put into a staging as they are. */
  readonly statements: readonly IAutoMovieStagingStatement[];

  /** How the body begins. */
  readonly start: IAutoMovieStagingBodyStart;

  /** How true it is to the recording. */
  readonly report: IAutoMovieClipFitReport;
}

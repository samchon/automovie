import type { IAutoMovieStagingBodyStart } from "../IAutoMovieStagingBodyStart";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieClipFitReport } from "./IAutoMovieClipFitReport";

/** A recording as statements for one body. */
export interface IAutoMovieClipFit {
  /**
   * Relations, a way of the root and a base of the joints, to be put into a staging as
   * they are. The recorded angles are a base and no wishes, so they are played as they
   * stand, and only what does not hold on them is solved.
   */
  readonly statements: readonly IAutoMovieStagingStatement[];

  /** How the body begins. */
  readonly start: IAutoMovieStagingBodyStart;

  /** How true it is to the recording. */
  readonly report: IAutoMovieClipFitReport;
}

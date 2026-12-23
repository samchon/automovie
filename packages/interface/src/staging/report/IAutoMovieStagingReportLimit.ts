import type { IAutoMovieStagingAnswer } from "./IAutoMovieStagingAnswer";
import type { IAutoMovieStagingOpponentLimit } from "./IAutoMovieStagingOpponentLimit";

/** One limit of a rig over one interval. */
export interface IAutoMovieStagingReportLimit {
  /** The limit. */
  readonly limit: IAutoMovieStagingOpponentLimit;

  /** What was found. */
  readonly answer: IAutoMovieStagingAnswer;
}

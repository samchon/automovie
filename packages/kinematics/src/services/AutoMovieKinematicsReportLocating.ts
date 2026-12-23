import type {
  IAutoMovieStaging,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { locateReport } from "../internal/condition-judging/locateReport";

/** Tell a report where its statements stand in the source today. */
export namespace AutoMovieKinematicsReportLocating {
  /** What is asked. */
  export interface IProps {
    /** The report. */
    readonly report: IAutoMovieStagingReport;

    /** The staging as it is declared now. */
    readonly staging: IAutoMovieStaging;
  }

  /**
   * Put the present place of each statement into the report.
   *
   * A line that was added above a staging changes no motion, so neither the motion
   * nor the report is made again for it. A stored report gets its places the same
   * way. Nothing else of the report changes, and the given one stays as it was.
   *
   * It refuses a report of another staging, and one that names a statement which the
   * staging does not have. The cost grows with the statements.
   */
  export function locate(props: IProps): IAutoMovieStagingResult<IAutoMovieStagingReport> {
    return locateReport(props);
  }
}

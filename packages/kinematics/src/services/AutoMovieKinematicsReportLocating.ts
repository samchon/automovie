import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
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

    /** The current place when the compiler stores locations separately from the statements. */
    readonly locationOf?: (
      statement: IAutoMovieStagingStatement,
    ) => IAutoMovieCompilerLocation | undefined;
  }

  /**
   * Put the present place of each statement into the report.
   *
   * A line that was added above a staging changes no motion, so neither the motion
   * nor the report is made again for it. A stored report gets its places the same
   * way. Nothing else of the report changes, and the given one stays as it was.
   * A relation created by a sticking contact keeps its address and follows the
   * source location of the meeting that joined the links.
   * The end and coordinates of shared tracks follow the group that declares the tracks.
   *
   * An entry whose statement the staging no longer has keeps its last place, with an error.
   * So does each one of a report of another staging that names no statement of this one. The
   * cost grows with the statements.
   */
  export function locate(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport> {
    return locateReport(props);
  }
}

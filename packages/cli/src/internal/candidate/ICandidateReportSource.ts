/** A published render, read from its `render-report.json`. */
export interface ICandidateReportSource {
  type: "report";

  /** Project-relative path of the render report. */
  report: string;
}

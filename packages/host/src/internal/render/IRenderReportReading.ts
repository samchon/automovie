import type { IRenderReport } from "./IRenderReport";

/** A render report another command can use, or why it cannot. */
export type IRenderReportReading =
  | IRenderReportReading.ISuccess
  | IRenderReportReading.IFailure;

export namespace IRenderReportReading {
  /** A report whose fields all have their types. */
  export interface ISuccess {
    success: true;
    report: IReport;
  }

  /** A report that is absent, malformed or of another form. */
  export interface IFailure {
    success: false;
    type: "missing" | "damaged" | "other-format";

    /** The report and what is wrong with it, without a final period. */
    reason: string;
  }

  /** The fields other commands read. */
  export interface IReport extends Pick<
    IRenderReport,
    | "subject"
    | "revision"
    | "status"
    | "video"
    | "source"
    | "frames"
    | "delivery"
    | "cut"
    | "findings"
  > {
    /** The delivery's file name, or null in a report from before it was kept. */
    output: string | null;

    /** Why the attempt published no film. */
    failure?: Pick<IRenderReport.IFailure, "message">;
  }
}

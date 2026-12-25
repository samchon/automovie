import type { AutoMovieDiagnosticNumber } from "../index";

/**
 * Report members with JSON-safe numbers, for the direction, SQP/tightening and
 * trial records.
 *
 * Those records hold scalars and one fixed nested record, no arrays. Field
 * meanings and units stay those of the original report.
 */
export type AutoMovieDiagnosticScalars<Report> = Report extends number
  ? AutoMovieDiagnosticNumber
  : Report extends object
    ? { [Key in keyof Report]: AutoMovieDiagnosticScalars<Report[Key]> }
    : Report;

import type { IReadingFault } from "./IReadingFault";
import type { IReadingReport } from "./IReadingReport";

/** Note what a check has found. */
export function addFinding(report: IReadingReport, fault: IReadingFault): void {
  const { warning, value, ...rest } = fault;
  (warning ? report.warnings : report.errors).push({
    domain: "compiler",
    producer: report.producer,
    severity: warning ? "warning" : "error",
    path: "",
    sources: [],
    iterations: [],
    value: value ?? null,
    ...rest,
  });
}

import type { IReadingFault } from "./IReadingFault";
import type { IReadingFinding } from "./IReadingFinding";
import type { IReadingReport } from "./IReadingReport";

/** Note what a check has found. */
export function addFinding(report: IReadingReport, fault: IReadingFault): void {
  const { warning = false, told = false, remedy, value, ...rest } = fault;
  const finding: IReadingFinding = {
    domain: "compiler",
    producer: report.producer,
    severity: warning ? "warning" : "error",
    path: "",
    sources: [],
    iterations: [],
    value: value ?? null,
    ...rest,
  };
  if (remedy !== undefined) report.remedies.set(finding, remedy);
  (remedy !== undefined ? report.errors : warning ? report.warnings : told ? report.told : report.errors).push(
    finding,
  );
}

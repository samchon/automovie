import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";

/** Answer with a value, or without one when anything was refused. */
export function closeReport<Value>(report: IReadingReport, value: Value): IAutoMovieStagingResult<Value> {
  const warnings = report.warnings.length > 0 ? { warnings: report.warnings } : {};
  return report.errors.length > 0
    ? { success: false, value: null, errors: report.errors, ...warnings }
    : { success: true, value, ...warnings };
}

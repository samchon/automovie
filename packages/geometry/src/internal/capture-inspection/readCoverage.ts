import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { readTime } from "../capture-clock/readTime";
import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Read a coverage interval and the diagnostic outcome spanning it.
 */
export function readCoverage(
  value: unknown,
): IAutoMovieInspectionDiagnostics.ICoverageRange | null {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  const coverage: ICaptureRecordFields | null = readCaptureRecordFields(fields?.coverage);
  if (
    fields === null ||
    coverage === null ||
    typeof fields.scope !== "string" ||
    !isCount(fields.samples) ||
    fields.samples === 0 ||
    (fields.sampledShotClock !== undefined &&
      fields.sampledShotClock !== true) ||
    typeof coverage.check !== "string" ||
    typeof coverage.key !== "string" ||
    typeof coverage.required !== "boolean" ||
    (coverage.paths !== undefined &&
      (!Array.isArray(coverage.paths) ||
        !coverage.paths.every(
          (path: unknown) => typeof path === "string" && path.trim() !== "",
        ))) ||
    (coverage.basis !== undefined &&
      coverage.basis !== "static" &&
      coverage.basis !== "swept") ||
    !(
      coverage.success === true ||
      (coverage.success === false &&
        (coverage.type === "deferred" ||
          coverage.type === "unsupported" ||
          coverage.type === "excluded") &&
        typeof coverage.reason === "string")
    )
  )
    return null;
  const first: IAutoMovieInspectionDiagnostics.ITime | null =
    readTime(fields.first);
  const last: IAutoMovieInspectionDiagnostics.ITime | null =
    readTime(fields.last);
  if (first === null || last === null) return null;
  const range: IAutoMovieInspectionDiagnostics.ICoverageRange =
    value as IAutoMovieInspectionDiagnostics.ICoverageRange;
  return first === fields.first && last === fields.last
    ? range
    : { ...range, first, last };
}
